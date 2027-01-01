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
./blood/bloodjs -e 'print([2,3,4].map(x => x*x).join(", "))'
./blood/bloodjs -p blood/tests/functions.js
echo 'print(6 * 7)' | ./blood/bloodjs
```

File, standard input and `-e` modes print explicit script output. The
`-p file` form also prints the final evaluation value. Errors report a
zero-based source byte offset and exit with a nonzero status.

## Use from Blood

Within the `bloodjs` namespace, a context preserves global bindings and
closures across calls. The caller handles `JsError` and drains output.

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

## Check compatibility

| Command | Coverage |
| --- | --- |
| `make blood-test` | Blood runtime tests, including errors and context reuse |
| `make blood-compare` | Local scripts compared with the C engine |
| `make blood-muon-test` | Also run the sibling Muon JS integration and basic feature cases |
| `make blood-build` | Development executable at `blood/bloodjs` |
| `make blood-release` | Optimized executable at the same path |

Both comparison targets build development BloodJS and C QuickJS and use
Python 3 to compare output and final values. Override the sibling checkout
with `MUON_JS=/path/to/muon-js`. The [comparison runner](blood/compare.py)
reads literal test cases from the Rust project's shell script. It needs
no Rust build. To compare an existing release build, run
`python3 blood/compare.py ../muon-js` with both executables present.

## Port status

- [Lexer](blood/lexer.blood) and [compiler](blood/compiler.blood) handle
  decimal numbers, quoted strings, comments, declarations, expressions,
  branches, loops, functions and arrow functions.
- [VM](blood/vm.blood) executes stack bytecode with lexical scopes,
  recursion, closures, short-circuit operators and loop control.
- [Values](blood/value.blood), [contexts](blood/context.blood) and
  [methods](blood/methods.blood) implement primitive conversions, objects,
  arrays and selected string, array, Math and console operations.

This is a subset of JavaScript. Missing features include modules, classes,
prototype chains, `this` binding, exceptions, regular expressions, BigInt,
promises, generators, and most standard library and QuickJS host APIs.
Hoisting, automatic semicolon insertion, assignment targets, coercion,
Unicode, number formatting and object display differ from ECMAScript.
For example, strings keep surrogate pairs intact and arrays display as
objects unless explicitly joined.

Each evaluation has a one-million-instruction budget and nesting and
call-depth limits of 128. Objects, closures, captured scopes and associated
bytecode live until context disposal. There is no tracing garbage collector
or heap limit. Use trusted scripts and short-lived contexts. The comparison
suite covers selected programs and does not measure Test262 conformance.

The original `make`, `make qjs` and `make test` targets still build and
test C QuickJS. See [the upstream documentation](doc/quickjs.texi).
