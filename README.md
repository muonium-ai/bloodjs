# BloodJS

BloodJS is an experimental JavaScript interpreter written in Blood. The
[Blood package](blood/) implements its own lexer, bytecode compiler, VM and
runtime. It uses the Muon JS Rust port as a design reference. The original
QuickJS C sources and build remain available for compatibility testing.

## Run

Tested with Blood 0.0.28 on Apple Silicon. Run from the repository root.
The Makefile checks `~/.blood/bin/blood` and then the shell search path.
Use `make blood-build BLOOD=/path/to/blood` to select another compiler.

```sh
make blood-release
./blood/bloodjs examples/hello.js
./blood/bloodjs -m examples/hello_module.js
./blood/bloodjs blood/tests/modules/jobs.mjs
./blood/bloodjs blood/tests/modules/streams.mjs
./blood/bloodjs blood/tests/modules/await.mjs
./blood/bloodjs -e 'const a = [10, 2, 1]; print(a.toSorted((x,y) => x-y), a)'
./blood/bloodjs -e 'const s = String.fromCodePoint(0x1f4a1); print(s.length, s.codePointAt(0).toString(16))'
./blood/bloodjs -e 'print((1.125).toFixed(2), Number.parseInt("ff", 16), Math.imul(-1, 7))'
./blood/bloodjs -e 'const options = {}; options.flags ??= 3; print(options?.flags & 1)'
./blood/bloodjs -e 'import("./blood/tests/modules/counter.js").then(m => print(m.increment()))'
./blood/bloodjs -e 'async function twice(n) { return 2 * await n; } twice(21).then(print)'
./blood/bloodjs -e 'function* values() { yield 1; yield* [2, 3]; } for (let n of values()) print(n)'
./blood/bloodjs -e 'print([2,3,4].map(x => x*x).join(", "))'
./blood/bloodjs -p blood/tests/functions.js
./blood/bloodjs -e 'print("item:42".replace(/(\w+):(\d+)/, "$1=$2"))'
./blood/bloodjs --gc-stats blood/tests/fields.js
./blood/bloodjs --std blood/tests/weak.js
./blood/bloodjs --std blood/tests/timers.js
./blood/bloodjs --std --max-steps 16000000 tests/test_builtin.js
echo 'print(6 * 7)' | ./blood/bloodjs
```

File, standard input and `-e` modes print explicit script output. The
`-p file` form also prints the final evaluation value. Errors report a
zero-based source byte offset and exit with a nonzero status.
Use `-m file` for a module or pass a file ending in `.mjs`. The CLI drains
Promise jobs after successful evaluation and exits with a nonzero status
if any rejections remain unhandled. Both scripts and modules can read
local files using dynamic imports. Run trusted code only.
The optional leading `--gc-stats` flag collects after evaluation and reports
before and after counts on standard error. Counts refer to live slots and
bytecode instructions, not bytes.

The CLI accepts `--std`, `--gc-stats` and `--max-steps N` in any order
before the input. The `--std` option exposes
`std.gc()` and enables reachability checks on `WeakRef.deref()`.
The CLI traces active scopes, call operands and iterators to update weak
references and queue cleanup work. It defers slot reuse and bytecode
compaction until evaluation returns.

With `--std`, [timers](blood/timers.blood) include `os.setTimeout(fn, ms)`,
`os.clearTimeout(id)` and `os.sleepAsync(ms)`. The CLI drains Promise and
module jobs before each ready timer. A callback receives no arguments.
A thrown callback error goes to standard error and later timers still run.
Other QuickJS `std` and `os` APIs are unavailable.

## Use from Blood

Within the `bloodjs` namespace, a context preserves global bindings and
closures across calls. The caller handles `JsError` and drains output.

The CLI samples the wall clock and local UTC offset at startup. It refreshes
the wall clock before each timer callback.
Embedded contexts default to the Unix epoch and UTC. Call
`JS_SetDateClock(mut ctx, unix_ms, east_minutes)` to set or refresh the
snapshot before evaluating a script. Within a snapshot, `Date.now()` stays
fixed and the same offset applies to every date, including across daylight
saving transitions.

```blood
fn example() -> str fails { JsError } {
    let ctx = JS_NewContext()
    let _setup = JS_Eval(mut ctx, "const twice = x => x * 2")?
    let value = JS_Eval(mut ctx, "twice(21)")?
    JS_ToString(value)
}
```

Use `JS_GetProperty` and `JS_SetProperty` with values from the same context.
`JS_TakeOutput(mut ctx)` returns and clears buffered console output. These
functions use native Blood types. The QuickJS C ABI is still specific to
the C implementation.

`JS_EvalModule(mut ctx, path)?` requires `std.sys.Fs` and returns a namespace
object. The context caches modules by normalized path and format, retaining
live bindings and remembering evaluation failures across calls.
The call processes jobs until top-level evaluation finishes. If the queue
empties while evaluation is suspended, the host receives an unsettled
top-level await error. After resolving the awaited Promise, the host can
call `JS_EvalModule` again to resume the same evaluation.

For a script loaded from a file, use `JS_EvalScript(mut ctx, source, path)?`
so relative imports resolve from that file. `JS_Eval` resolves them from the
working directory. To enable local file loading, use
`JS_RunModuleJobs(mut ctx)?` or `JS_ExecuteModuleJob(mut ctx)?`. Both require
`std.sys.Fs` and service the same FIFO queue as ordinary Promise jobs.

Embedding hosts control when Promise callbacks run. After evaluating a
script or module, call `JS_RunJobs(mut ctx)?` to drain the queue or
`JS_ExecutePendingJob(mut ctx)?` to run one job (returns false when empty).
These filesystem-free runners reject dynamic imports by default.
`JS_RunJobs(mut ctx, true)?` stops before an import so a filesystem-enabled
runner can take over.
Jobs use the remaining instruction budget of the latest evaluation.
After draining, `JS_TakeUnhandledRejections(mut ctx)` returns and clears
the outstanding rejection reasons.

Async functions run synchronously until the first `await`. Even awaiting
a plain value schedules a job. Synchronous generators start on the first
`next()` and resume without draining the Promise queue. Async generators
return a Promise for each `next()`, `throw()` or `return()` call. Drain jobs
to advance outstanding requests, including cleanup on early loop exits.

## Manage memory in a long-lived context

Call `JS_RunGC` between evaluations to collect unreachable objects, closures,
captured scopes and bytecode. The [collector](blood/gc.blood) follows global
bindings, built-in prototypes, cached modules, queued jobs, unreported
rejections and every value in the host roots vector.
It handles cycles and keeps live handles stable. Pass all host values you
intend to keep, including any `JsError.thrown` values. An unrooted handle
that the script no longer references expires on collection. Its slot may
be reused.

```blood
fn collect_example() -> str fails { JsError } {
    let ctx = JS_NewContext()
    let roots: Vec<JSValue> = []
    roots.push(JS_Eval(mut ctx, "({answer: 42})")?)
    let _live = JS_RunGC(mut ctx,roots)
    let answer = JS_ToString(JS_GetProperty(ctx,roots[0],"answer"))
    roots.clear()
    let _after = JS_RunGC(mut ctx,roots)
    answer
}
```

`JS_GetGCStats(ctx)` returns counts without collecting. The collector reuses
free slots and shrinks large unused tails. It runs only when requested, so
hosts should choose a collection interval appropriate for their workload.

## Check compatibility

See the [compatibility results and roadmap](blood/COMPATIBILITY.md) for the
upstream failures and the next milestones.

| Command | Coverage |
| --- | --- |
| `make blood-test` | Blood runtime tests, including errors and context reuse |
| `make blood-compare` | Local scripts compared with the C engine |
| `make blood-muon-test` | Also run Muon JS integration, basic feature and selected language cases |
| `make blood-build` | Development executable at `blood/bloodjs` |
| `make blood-release` | Optimized executable at the same path |

After building both engines, run `python3 blood/generate_unicode.py --check`
to verify the generated tables and compare normalization and case conversion
for all mapping keys and Hangul syllables. The check also compares every
generated RegExp property alias on sample text. Run it without `--check` to
regenerate [the tables](blood/unicode_data.blood) after updating QuickJS's
`libunicode-table.h`. Only the generator needs a C compiler.

Both comparison targets build development BloodJS and C QuickJS and use
Python 3 to compare output and final values. Module fixtures and
`examples/hello_module.js` run with `-m` on both engines and compare output.
Both run the full `tests/test_builtin.js` with `--std`. BloodJS uses
`--max-steps 16000000` for this file to cover the 100,000-unit string test.
The runner separately checks 20 functions from this checkout’s built-in suite
with their assertion helpers and dependencies. These include the function,
array, string, math, number, eval, JSON, Map, RegExp and source position tests. Override the sibling checkout
with `MUON_JS=/path/to/muon-js`. The [comparison runner](blood/compare.py)
reads literal test cases from the Rust project's shell script. It needs
no Rust build. It extracts eight functions from the sibling
`tests/mquickjs/test_language.js` fixture to check arithmetic, bitwise
operators, conversions, equality, updates, object operations, prototypes
and arguments. It runs the full `tests/mquickjs/test_closure.js` and
`tests/mquickjs/test_loop.js` fixtures unchanged, including recursive
named expressions and eight exception tests. It also runs the
`test_function`, `test_enum`, `test_array`, `test_string`, `test_string2`,
`test_math`, `test_number`, `test_json` and `test_regexp` functions from
`test_builtin.js`. These cover array mutation and stable sorting, UTF-16
indexing, number formatting, a 100-level JSON round trip and a pattern
with 10,000 nested groups. For the latter fixture the runner gives the C
QuickJS reference process a 6,000,000-byte stack limit. BloodJS uses its default instruction
budget for that isolated RegExp fixture. To compare an existing release build, run
`python3 blood/compare.py ../muon-js` with both executables present.

## Port status

- [Lexer](blood/lexer.blood) and [compiler](blood/compiler.blood) handle
  Unicode identifiers and identifier escapes, decimal numbers, quoted
  strings, comments, declarations, expressions,
  branches, loops, functions and arrow functions. Template literals support
  nested interpolation, multiline strings and escapes. [Tagged templates](blood/templates.blood)
  preserve the receiver and pass unconverted substitutions alongside a frozen
  array shared by calls at the same site. Invalid escapes produce an `undefined`
  cooked segment while preserving its source in `.raw`. `String.raw` also accepts
  array-like raw segments and uses the same output limit as array joining.
- [Binding patterns](blood/bindings.blood) support nested array and object
  destructuring, aliases, skipped array elements, defaults and rest names
  in declarations, parameters, loop declarations and assignments to existing
  names. Assignment expressions return the original source. Array patterns
  consume synchronous iterables and skip reading the value of an elided element. Default expressions
  run from left to right when the input is `undefined`.
- [VM](blood/vm.blood) executes stack bytecode with lexical scopes,
  recursion, closures, short-circuit operators, `switch` with fallthrough,
  `do…while` and labeled exits from loops, blocks and other statements.
  Non-strict scripts accept initialized `var` declarations in `for…in`.
  Proxy enumeration rechecks each property before yielding its key.
- [Operators](blood/operators.blood) include 32-bit bitwise operations,
  signed and unsigned shifts, exponentiation and compound assignments.
  Optional chaining supports property reads, computed keys, calls and
  deletion. Nullish coalescing (`??`) preserves falsy values such as zero.
  Logical assignments (`&&=`, `||=`, `??=`) skip the right operand and the
  setter when the current value determines the result.
- [Exception handling](blood/exceptions.blood) supports throwing arbitrary
  values, optional catch bindings, rethrowing and `finally` during returns
  and loop exits. Built-in error constructors include `Error`, `TypeError`,
  `ReferenceError`, `RangeError`, `SyntaxError`, `URIError`, `EvalError`,
  `AggregateError` and `SuppressedError`. Constructors accept an optional
  `cause`. `Error.isError` distinguishes errors from objects that merely
  inherit from `Error.prototype`.
  An explicit uncaught throw preserves its value in `JsError.thrown`.
- [Explicit resource management](blood/resources.blood) supports `using` and
  `await using` in blocks, function bodies, modules and `for…of` heads.
  Each declaration captures the disposal method once. Scope exits release
  resources in reverse order and retain earlier failures in `SuppressedError`.
  [DisposableStack and AsyncDisposableStack](blood/disposable_stack.blood)
  support `use`, `adopt`, `defer`, `move` and the corresponding disposal methods.
  Async cleanup waits for each callback before starting the next.
- [Source locations](blood/stack_trace.blood) provide `Error.prototype.stack`
  for active JavaScript calls. Script functions expose `fileName`, `lineNumber`
  and `columnNumber`. Syntax errors from `eval` and `JSON.parse` report positions
  relative to their input. Lines and columns start at one, and a Unicode scalar
  counts as one column. The host API still reports UTF-8 byte offsets.
- [Iteration](blood/iteration.blood) covers `for…in` across prototype
  chains and `for…of` over synchronous iterables. `Object.keys`, `Object.values`
  and `Object.entries` enumerate own properties in numeric-index then
  insertion order.
- The [iterator protocol](blood/iterator_protocol.blood) supports custom
  `Symbol.iterator` and `Symbol.asyncIterator` methods. Each consumer caches
  `next` when it opens the iterator. Early loop exits and short destructuring
  patterns call `return` when available. Arrays expose `keys`, `values` and
  `entries`. Explicit iterators share their position across calls to `next`,
  spread and loops.
- [Synchronous iterator helpers](blood/iterator_helpers.blood) include
  `Iterator.from`, `Iterator.concat`, `Iterator.zip` and `Iterator.zipKeyed`.
  [Lazy transforms](blood/iterator_lazy.blood) support `map`, `filter`, `flatMap`,
  `drop`, `take`, `chunks` and `windows`. [Consumers](blood/iterator_consume.blood)
  include `forEach`, `reduce`, `some`, `every`, `find`, `includes`, `join` and
  `toArray`. [Joint iteration](blood/iterator_zip.blood) supports shortest,
  longest with padding, and strict modes. Iterator objects support
  `Symbol.dispose` and custom iterators can extend `Iterator`. Async generator
  iterators inherit `Symbol.asyncIterator` and `Symbol.asyncDispose`. Async disposal
  waits for `return()` and propagates cleanup errors through its promise.
- [Built-in function objects](blood/intrinsics.blood) expose configurable,
  non-writable `name` and `length` properties. Anonymous classes in variable
  initializers and binding defaults receive a name before static initialization.
- [Arrays](blood/arrays.blood) support sparse literals, writable `length`,
  `at`, `includes`, `indexOf`, `lastIndexOf`, `push`, `pop` and nested joins.
  `includes` treats holes as `undefined` and can find `NaN`. Index searches
  skip holes. Joining an array limits the result to 16 MiB of UTF-8 text.
- [Array callbacks and factories](blood/array_callbacks.blood) include
  `Array.from`, `Array.of`, `map`, `filter`, `forEach`, `every`, `some`,
  `reduce`, `reduceRight`, `flat`, `flatMap` and the four `find` variants.
  `Array.from` accepts synchronous iterables and array-like objects.
- [Range operations](blood/array_ranges.blood) include `slice`, `splice`,
  `shift`, `unshift`, `reverse`, `concat`, `fill` and `copyWithin`.
  Borrowed methods including callbacks, searches, sorting and range operations
  accept array-like receivers and route indexed operations through proxy traps.
  [Array species](blood/array_species.blood) controls the result constructor
  for `map`, `filter`, `flat`, `flatMap`, `slice`, `splice` and `concat`. Concatenation honors
  `Symbol.isConcatSpreadable` and preserves holes.
  `toReversed`, `toSpliced`, `toSorted` and `with` produce dense copies.
  [Stable sorting](blood/array_sort.blood) supports comparator functions
  and orders explicit `undefined` entries before holes.
- [Modules](blood/modules.blood) support static default, named, namespace
  and side-effect imports, re-exports, live bindings and cyclic dependencies.
  Use relative or absolute file paths. Import attributes support
  `with { type: "json" }` and `with { type: "text" }`.
- [Dynamic imports](blood/dynamic_import.blood) return Promises and accept
  an options object such as `{ with: { type: "json" } }`. Concurrent imports
  share evaluation and namespace identity. Each module has its own
  `import.meta` with `main` and `url`. The CLI uses `PWD` for relative file
  URLs. Embedded hosts can pass absolute paths for absolute URLs.
- [Top-level await](blood/module_jobs.blood) and top-level `for await…of`
  run in modules. Independent dependencies can start while another
  dependency is suspended. Importers wait for their dependencies.
- [Promises](blood/promises.blood) support synchronous executors, thenable
  adoption, FIFO callbacks, `then`, `catch`, `finally`, `resolve`, `reject`,
  `withResolvers`, `all`, `allSettled`, `race`, `any` and `try`. Combinators
  accept synchronous iterables.
  `Promise.any` fulfills on the first fulfillment. If every input rejects,
  `AggregateError.errors` lists the reasons in input order. Empty input
  rejects with an empty list. `Promise.try` calls its callback synchronously,
  adopts its result and turns thrown values into rejections.
- [Async functions](blood/suspension.blood) include declarations, expressions,
  arrows and methods. Suspended calls retain operands, lexical scopes,
  loop positions and pending `try`/`catch`/`finally` completions across jobs
  and garbage collection.
- [Generators](blood/generators.blood) support `function*`, generator methods,
  `yield`, `yield*`, `next(value)`, `throw(error)` and `return(value)`.
  Exiting a `for…of` loop early closes the generator and runs its cleanup.
- [Async generators](blood/async_generators.blood) support `async function*`,
  object and class methods, and module exports. Requests run in order,
  including requests queued before the generator finishes. Both `yield*`
  in async generators and `for await…of` in async functions and generators
  prefer async iterables and fall back to synchronous iterables.
  The loop waits for iterator cleanup on `break`, `return` and `throw`.
- [JSON](blood/json.blood) uses Blood's standard JSON decoder and maps the
  result into runtime values. `JSON.parse` accepts a reviver. `JSON.stringify`
  supports replacer callbacks, property lists, indentation, `toJSON` and
  cycle detection. Parsing treats `__proto__` as an ordinary data key.
- The [regular expression compiler](blood/regexp.blood) and
  [matcher](blood/regexp_vm.blood) implement literals, `RegExp`, `exec`,
  `test`, `lastIndex`, and the `d`, `g`, `i`, `m`, `s`, `u`, `v`, `y` flags. Patterns
  support character classes, anchors, word boundaries, alternation, greedy
  and lazy quantifiers, numbered and named captures and backreferences,
  and positive and negative lookahead and lookbehind. The `d` flag adds
  UTF-16 start and end offsets in `indices` and `indices.groups`.
  Successful matches update legacy properties such as `RegExp.$1` and `RegExp.input`.
- [Unicode property escapes](blood/regexp_unicode.blood) support `\p{…}` and
  `\P{…}` for general categories, binary character properties, scripts and script
  extensions. [Unicode sets](blood/regexp_sets.blood) in `v` mode support nested
  classes, intersection (`&&`), subtraction (`--`) and strings such as `[\q{ab|cd}]`.
- [String matching](blood/regexp_string.blood) includes `match`, `search`,
  `replace`, `replaceAll` and regex separators for `split`. Replacements
  accept functions or strings with capture and context substitutions.
  Named groups are available as `$<name>` in templates and as the final
  argument to replacement callbacks.
- [String operations](blood/methods.blood) support UTF-16 indexing, `at`,
  `charAt`, `charCodeAt`, `codePointAt`, `slice`, `substring`, `concat`,
  forward and reverse searches, split limits, padding and trimming.
  [UTF-16 conversion](blood/utf16.blood) supports `String.fromCharCode`,
  `String.fromCodePoint`, `isWellFormed` and `toWellFormed`. String
  iteration visits code points while `split("")` visits code units.
  Methods on `String.prototype` use the call receiver. Use `bind` to keep
  a receiver when storing a method for later. The Blood API represents
  these methods with `JSValue.Native` in place of `StringMethod` and `UnitMethod`.
- [Unicode normalization](blood/unicode.blood) supports NFC (default), NFD,
  NFKC and NFKD, including Hangul and isolated UTF-16 surrogates. Uppercase
  and lowercase conversion support multi-character mappings and Greek final
  sigma. Locale-specific case conversion is unsupported.
- [Dates](blood/date_api.blood) support `Date`, `new Date`, `Date.now`,
  `Date.UTC`, `Date.parse`, local and UTC getters and setters, ISO and UTC
  formatting, and JSON serialization. The [parser](blood/date_parse.blood)
  accepts ISO dates and timestamps with numeric offsets and a subset of
  English month formats.
- [Internationalization](blood/intl.blood) includes partial `Intl.DateTimeFormat`,
  `Intl.NumberFormat` and `Intl.ListFormat` support. All three expose `format`, `formatToParts`,
  `resolvedOptions` and `supportedLocalesOf`. The [calendar formatter](blood/intl_date.blood)
  handles Gregorian date styles, individual date and clock fields, Latin
  and Arabic-Indic digits, UTC, fixed offsets and the host clock snapshot.
  Named time zones, daylight saving rules, time styles and ranges remain
  unsupported. List formatting accepts iterables of strings for conjunction,
  disjunction and unit lists in long, short and narrow styles.
  The [number formatter](blood/intl_number.blood) supports decimal, percent
  and currency styles, standard, scientific and engineering notation, grouping,
  sign display, accounting patterns and fraction or significant digit limits.
  It preserves BigInt precision and handles decimal strings with explicit
  exponents from −10,000 through 10,000 directly. Larger exponents fall back
  to Number conversion. It uses Latin digits and rounds ties away from zero.
  Compact notation, unit styles, currency names, alternative rounding modes
  and number ranges remain unsupported.
  The [formatter locale tables](blood/intl_data.blood) cover `en`, `en-US`, `en-GB`, `de`,
  `fr`, `es`, `ja`, `zh`, `zh-Hant`, `ar`, `ru`, `pt`, `pt-BR`, `it`, `ko` and `nl`.
  Locale matching tries the language and script or region, then the language
  alone, with `en-US` as the default. Locale validation is partial.
  Run `python3 blood/generate_intl.py` with the local QuickJS executable
  to refresh the tables. The BloodJS runtime uses the checked-in data.
- [Intl.DurationFormat](blood/intl_duration.blood) formats duration records
  and ISO 8601 duration strings in long, short, narrow and digital styles.
  It supports per-unit display options, `formatToParts` and up to nine
  fractional digits. The formatter uses integer arithmetic when combining
  subsecond units. The generated labels cover the 16 formatter locales
  above. As in the bundled QuickJS, some units use bare English names
  and formatted parts retain Latin digits.
- [Intl.DisplayNames](blood/intl_display.blood) looks up language, region,
  script, currency, calendar and date/time field names. The bundled QuickJS
  provides English and French labels. Other locales use the requested
  fallback. `Intl.getCanonicalLocales()` canonicalizes and deduplicates
  locale lists. `Intl.supportedValuesOf()` returns QuickJS's lists of
  calendars, collations, currencies, numbering systems, time zones and
  units. Some formatters support only a subset of those values.
- [Intl.Segmenter](blood/intl_segmenter.blood) provides iterable segments,
  UTF-16 indices, `containing()` lookups and word-like flags. Grapheme
  handling includes combining marks, Hangul jamo, Thai marks and emoji
  sequences. It follows the bundled QuickJS experimental rules, which
  group runs of word-like characters and treat a nonempty sentence input
  as one segment. Full Unicode boundary detection remains unsupported.
- [Intl.Locale](blood/intl_locale.blood) accepts language tags and locale
  objects, exposes their components, and supports Unicode option overrides.
  `maximize()` and `minimize()` use the bundled QuickJS likely-subtag data.
  `getTextInfo()` returns the direction of the explicit or inferred script.
  Alias handling and extension validation are partial. Calendar, collation,
  hour cycle, numbering system, time zone and week preference methods
  remain unsupported.
- [Intl.PluralRules](blood/intl_plural.blood) supports `select`, `selectRange`,
  `resolvedOptions` and `supportedLocalesOf`. It rounds decimal strings
  and BigInt values directly and supports nine rounding modes. The bundled
  QuickJS uses a limited set of locale rules, applies the same selection
  logic for cardinal and ordinal values, and returns `"other"` for valid
  ranges. BloodJS follows those choices. Significant digit limits take
  effect when both minimum and maximum are specified.
- [Intl.RelativeTimeFormat](blood/intl_relative.blood) supports all eight units
  from seconds through years, long, short and narrow styles, and automatic
  phrases such as “yesterday”. It exposes `format`, `formatToParts`,
  `resolvedOptions` and `supportedLocalesOf`. The generator extracts patterns
  for English, German, French, Spanish, Japanese, Chinese, Polish, Russian,
  Portuguese, Korean and Italian from the bundled QuickJS. Other languages
  use English wording. Number separators have limited regional coverage.
  As in QuickJS, `formatToParts` omits non-ASCII digit runs.
- [Intl.Collator](blood/intl_collator.blood) and `String.prototype.localeCompare`
  follow the bundled QuickJS experimental Intl behavior. BloodJS enables
  this by default. The bound `compare` function supports canonical
  decomposition, Unicode case folding, sensitivity, case ordering and
  punctuation filtering. Locale-specific rules include German phonebook
  and search comparisons and Turkish and Azerbaijani dotless i. Locale
  tailoring is partial. The `numeric` option appears in `resolvedOptions()`
  when requested, but digit strings still sort lexically.
- [Numeric parsing](blood/numbers.blood) supports binary, octal and
  hexadecimal literals, `parseInt`, `parseFloat`, and the Number predicates
  for finite values, NaN, integers and safe integers. Non-strict scripts
  also accept legacy octal integers such as `0755`. Math helpers include
  `imul`, `fround`, `trunc`, `sign`, logarithms and trigonometric functions.
- [Math.hypot and Math.sumPrecise](blood/math.blood) handle large and small
  numbers. `hypot` scales inputs before squaring. `sumPrecise` accepts a
  synchronous iterable of numbers and rounds the exact sum once to binary64.
- [BigInt](blood/bigint.blood) supports decimal, binary, octal and hex
  literals, signed arithmetic, bitwise operations, shifts and comparisons
  with Numbers and strings. The [BigInt API](blood/bigint_api.blood) includes
  `BigInt()`, `asIntN`, `asUintN`, `valueOf` and `toString` in bases 2–36.
  Number and BigInt literals accept underscores between digits, including
  fractional and exponent digits for decimal Numbers. String conversions
  keep their own grammar. Magnitudes are limited to 32,768 bits for BigInts.
  `Object(1n)` boxes a BigInt and supports `valueOf` and `toString`. Some native
  methods still use Number coercion.
- [Syntax checks](blood/syntax_validation.blood) catch conflicting declarations
  across blocks and switch cases, strict-mode binding errors, invalid parameter
  lists and duplicate object literal prototype setters before execution.
- [Primitive wrappers](blood/wrappers.blood) support `new Number`,
  `new Boolean`, `new String` and boxing those primitives through `Object`.
  String wrappers expose read-only UTF-16 indices and length. JSON serialization
  converts wrappers after calling the replacer.
- [Number formatting](blood/number_format.blood) rounds the exact binary64
  value for `toFixed`, `toExponential` and `toPrecision`.
  [Radix conversion](blood/radix.blood) supports bases 2 through 36.
- [Function calls](blood/functions.blood) support `call`, `apply` and `bind`.
  Direct function declarations in scripts and function bodies are hoisted.
  Closures created in default parameters retain a separate environment from
  variables declared in the function body.
  Named function expressions have a private binding for recursion. A final
  rest parameter collects extra arguments in a fresh array and can destructure
  them with an array or object pattern. Array literals,
  calls, constructors and `super()` can spread arrays, strings and synchronous
  generators as well as iterable collections. Calls with spread and `apply` accept up to 65,535 arguments.
  Bound constructors forward `new` and `instanceof` to the original target.
  `Function(...)` and `new Function(...)` compile parameter lists
  and a body in global scope using the existing script compiler.
  `Function.prototype.toString` preserves source text for JavaScript functions,
  arrows, classes and methods. Callable proxies, including revoked ones,
  return a native function string without invoking proxy traps.
  Function name inference and native function metadata are partial.
- [Global bindings](blood/global.blood) expose built-ins, script `var`
  declarations and script functions through `globalThis`. Global identifier
  access respects own property descriptors. Lexical bindings stay separate.
- [Direct eval](blood/eval.blood) reads caller bindings, including local
  `this` and `arguments`. Aliases, optional calls and `(0, eval)(source)`
  evaluate in global scope. Lexical declarations stay local to the evaluated
  script. Strict eval also isolates `var` and function declarations.
  Non-string inputs pass through unchanged. Evaluated code uses the same
  syntax subset as scripts. Direct eval and nested arrows retain the
  enclosing function’s `new.target` and a method’s `super` binding.
- Non-strict `with` statements look up names on the supplied object and its
  prototypes, respect `Symbol.unscopables` and preserve the receiver for
  bare method calls. Primitive boxing in `with` is incomplete.
- Comma expressions evaluate operands from left to right and return the
  last value. They work in parentheses, loop headers, computed property
  access, template substitutions, conditions, return and throw statements.
  Borrowed array methods require an array receiver.
- [Objects](blood/objects.blood) support constructor functions, class
  declarations and expressions, static and instance methods, getters, setters, prototype
  lookup, `new`, `instanceof`, `in` and property deletion. Direct method calls
  bind `this`. Arrow functions capture the enclosing `this` and `arguments`.
  Property updates evaluate the receiver and computed key once.
- Classes support `extends`, implicit argument forwarding, `super(...)`,
  inherited static members, and reading, calling, assigning and updating
  base properties through `super`. Bases include user constructors, `Object`,
  `Array`, collection constructors and the supported error constructors.
- Instance fields initialize per object before a base constructor body or
  after a derived constructor calls `super()`. Static fields and static
  initialization blocks run once in declaration order. Field names
  currently support identifiers only.
- [Private class members](blood/private_members.blood) include instance and
  static fields, methods, getters and setters. Each class evaluation creates
  distinct private names. Direct `eval` can use enclosing private names.
  The `#name in object` check tests the receiver itself, without following
  its prototype. Freezing the receiver leaves private fields writable.
- Object spread copies enumerable own properties, evaluates source getters
  and skips private members. Spreading `null` or `undefined` adds no keys.
- [Binary storage](blood/binary.blood) supports fixed and resizable `ArrayBuffer`,
  `DataView`, signed and unsigned 8/16/32-bit integer arrays, `Uint8ClampedArray`
  and 16/32/64-bit floating-point arrays. `BigInt64Array` and `BigUint64Array`
  preserve all 64 bits and wrap writes modulo 2⁶⁴. Typed arrays use little-endian
  storage. DataView defaults to big-endian and accepts a byte-order argument,
  including for `getBigInt64`, `getBigUint64`, `setBigInt64` and `setBigUint64`.
  [View methods](blood/binary_methods.blood) include overlapping `set`,
  shared `subarray`, copying `slice`, numeric sorting and iteration.
  [Resizing](blood/resize_buffer.blood) updates length-tracking views.
  Fixed views recover their original extent after regrowth, and discarded
  bytes read back as zeros. Transferring a buffer detaches all its views.
  `transfer` preserves the resize limit and `transferToFixedLength` drops it.
  The maximum buffer size is 16 MiB. Resizing charges the VM for allocation
  and scanning live views. Shared memory remains unsupported.
- [Collections](blood/collections.blood) include `Map` and `Set` with
  insertion order, SameValueZero keys, live iterators and `forEach`.
  Loops, destructuring, spread and `Array.from` consume them directly.
  `WeakMap` and `WeakSet` accept objects, functions and non-registered symbols. During
  `JS_RunGC`, a weak map keeps a value alive only when its key is reachable.
  [Set methods](blood/set_methods.blood) include `union`, `intersection`,
  `difference`, `symmetricDifference`, `isSubsetOf`, `isSupersetOf` and
  `isDisjointFrom`. They accept set-like objects with `size`, `has` and `keys`.
- [Weak references](blood/weak.blood) support `WeakRef.deref()` and
  `FinalizationRegistry` registration and cancellation. In embedded contexts,
  `JS_RunGC` clears unreachable targets and queues cleanup callbacks for live
  registries. Call `JS_RunJobs` or `JS_RunModuleJobs` to execute them. Holdings
  remain reachable through the queue. Cleanup timing can differ from QuickJS.
- [Symbols](blood/symbols.blood) support unique identities, descriptions,
  `Symbol.for` and `Symbol.keyFor` within a context, and `Object(symbol)`.
  Computed object literal keys, descriptors, proxy traps, object spread
  and `Object.assign` preserve symbol keys. `Reflect.ownKeys` includes them
  after string keys on ordinary objects. `Object.getOwnPropertySymbols`
  returns only symbols. JSON and `for...in` skip symbol keys.
  The VM supports `Symbol.iterator`, `Symbol.asyncIterator`,
  `Symbol.toPrimitive`, `Symbol.hasInstance` and
  `Symbol.toStringTag` hooks. Other well-known symbols are available as
  keys, but their protocols are unsupported.
  Some native helpers still coerce symbols differently from ECMAScript.
- [Property descriptors](blood/descriptors.blood) support data and accessor
  properties, `Object.defineProperty`, `Object.defineProperties`, descriptor
  inspection and `Object.getOwnPropertyNames`. Objects can be frozen, sealed
  or made non-extensible. Array length changes respect protected indices.
- `Reflect` supports property reads, writes, deletion, key enumeration,
  descriptors, prototype operations, extensibility checks, `apply` and
  `construct`. Distinct `newTarget` support covers script constructors and
  selected native constructors, including typed arrays.
  Property writes and deletes honor a leading `"use strict"` directive.
- [Proxy](blood/proxy.blood) and `Proxy.revocable` support ordinary objects,
  arrays and script functions. All 13 traps are available, including
  [descriptor, key, prototype and extensibility traps](blood/proxy_properties.blood).
  Missing traps forward to the target. Revocation releases the target and
  handler references. Native functions without object
  handles cannot be targets. Some native array methods and host property
  helpers bypass traps. Invariant checks on nested proxies can inspect the
  underlying target directly.
- Available helpers include `Object.create`, `Object.getPrototypeOf`,
  `Object.hasOwn`, `Object.is`, `Object.fromEntries`, `hasOwnProperty` and
  `Array.isArray`. `Object.assign` copies enumerable own properties to an
  object target and invokes source getters and destination setters.
- [Values](blood/value.blood), [contexts](blood/context.blood) and
  [methods](blood/methods.blood) implement primitive conversions, objects,
  arrays and selected string, array, Math and console operations.
  `String.prototype.repeat` limits the result to 16 MiB of UTF-8 text.

This is a subset of JavaScript. Missing features include package resolution,
network imports, `import.meta.resolve`, iterator helper methods,
Promise subclassing, browser timer globals, `extends null`
and most standard library and QuickJS host APIs.
Block and variable hoisting, automatic semicolon insertion, assignment targets, coercion,
Unicode, number formatting and object display differ from ECMAScript.
Script operators and the `String` and `Number` functions can call `valueOf`
and `toString`. The host helper `JS_ToString` uses a generic object
representation without running script code. Global and detached-call `this` behavior,
primitive wrappers, built-in property metadata, strict mode and argument
aliasing are incomplete.
The host property helpers access data directly. Script property reads and
writes invoke getters and setters through the VM. Property targets in
destructuring assignments, computed binding keys and computed class fields
are unsupported. Class methods and accessors support computed keys.
Stack traces omit most native frames and async callers that have already
returned. Error messages and some source positions differ from QuickJS.
Resource declarations share the VM's handler nesting budget. Resource
declarations in three-clause `for` heads and unbraced switch cases are
unsupported. Property enumeration snapshots keys before iteration.
JSON parsing is limited to 128 nested containers. Serialization and
reviver traversal share the VM depth budget. JavaScript strings containing
lone UTF-16 surrogates use a separate code-unit representation.
`JSON.stringify` escapes those units. Converting to a native Blood string
with `JS_ToString` replaces them with U+FFFD. JSON parsing, property keys
and regular expressions still rely on Unicode scalar strings.

The regex engine matches Unicode scalars and reports UTF-16 offsets.
Without `u` or `v`, this differs from JavaScript when a match would split a
surrogate pair. Unicode properties of strings such as `RGI_Emoji` are unsupported.
Nested `v` classes are limited to 64 levels.
Capture names use Unicode identifier properties and must be unique across
alternatives. Literal detection uses the previous
token and can misclassify a slash after a control statement. Patterns
allow 256 captures and up to 64 matcher levels including lookahead and lookbehind.

Each script or module evaluation starts with a fresh budget of one million
steps by default. Set a different budget with `--max-steps N` on the CLI or
`JS_SetInstructionLimit(mut ctx, limit)` before evaluation in Blood.
Nested `eval` calls share it and charge for source bytes and executed instructions.
Regex input, backtracking and non-ASCII normalization output before
composition also count against this budget. Parse nesting and
combined call and handler depth are limited to 128. Syntax failures occur
before execution. Instruction exhaustion bypasses script handlers and
cleanup blocks. The VM reclaims heap slots between evaluations. There is
no heap limit. Use trusted scripts. The comparison
suite covers selected programs. The [compatibility report](blood/COMPATIBILITY.md)
also tracks a [full Test262 run](blood/TEST262.md) against QuickJS.

The original `make`, `make qjs` and `make test` targets still build and
test C QuickJS. See [the upstream documentation](doc/quickjs.texi).
