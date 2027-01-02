# BloodJS compatibility with QuickJS

BloodJS matched QuickJS on all 47 selected probes and 207 comparison
scripts, including all six complete upstream files exercised. **Full
functional parity remains open.** Test262 coverage currently includes only Set.

The [earlier comparison](COMPARISON.md) records compatibility, performance
and binary size at `36d7b06`. Its timing and size measurements apply to that revision.

## Test results

| Check | Result |
| --- | --- |
| [Selected feature probes](feature_probes.py) | 47/47 matched |
| [Comparison scripts](compare.py), including Muon JS fixtures | 207/207 matched |
| BloodJS internal tests | 313/313 passed in each of development, release and AddressSanitizer builds |
| Complete upstream QuickJS test files exercised | 6/6 passed |
| Test262 `built-ins/Set` | 762/764 runnable scenarios passed, 2 skipped |

The comparison scripts include 14 functions extracted from the upstream
language file. Running them separately covers tagged templates, function
parameters and names, class and constructor behavior, numeric literals,
optional calls, arrow parsing, `delete`, global property descriptors and both
synchronous and asynchronous resource management. The runner also executes the complete
language file, including boxed primitive equality and parameter scope checks.

The comparison runner also checks 20 complete functions from the built-in
suite independently, including `test_function()`, `test_array()`, `test_math()`,
`test_eval()`, `test_regexp()`, `test_json()`, `test_map()` and
`test_line_column_numbers()`. The complete built-in file also passes with
`--max-steps 16000000` on BloodJS. Its string stress test builds and reads
100,000 UTF-16 units in each direction. The default one-million-step budget
still stops in `rope_concat()`. Only this file uses the higher budget.
Both engines run the built-in file and its isolated weak collection tests
with `--std`. The isolated `test_weak_map()`, `test_weak_map_cycles()` and
`test_weak_ref()` checks pass. A separate [weak reference script](tests/weak.js)
compares registration, cancellation and cleanup output with QuickJS.
The isolated `test_finalization_registry()` and `test_generator()` checks also
pass. The [timer comparison](tests/timers.js) checks callback order, cancellation
and delayed promises. The runner treats stderr from either engine in `--std`
mode as a failure so exceptions in asynchronous assertions are visible.

The comparison runner uses QuickJS's `--experimental` flag for Intl checks.
The isolated `test_dateTimeFormat()`, `test_numberFormat()`, `test_collator()`,
`test_listFormat()`, `test_relativeTimeFormat()`, `test_pluralRules()`,
`test_locale()`, `test_segmenter()`, `test_displayNames()` and `test_durationFormat()`
functions all pass. The runner also checks the complete Intl file.
BloodJS enables Intl by default. Across 16
locales the [date and list comparison](tests/intl.js) checks 768 dates and
864 lists. The [number comparison](tests/intl_number.js) checks 1,920 formatted
values and 192 part arrays, plus BigInt, decimal strings, resolved options
and invalid inputs.

The [collation comparison](tests/intl_collator.js) checks 1,080 bound
comparisons and 135 `localeCompare` calls across nine locale tags. The
[Unicode check](generate_unicode.py) compares each of 1,585 case fold
mappings against QuickJS. Both engines accept `numeric: true` but still
sort digit strings lexically, so "10" sorts before "2".

The [relative time comparison](tests/intl_relative.js) checks 6,048
formatted values and 420 part arrays across 14 locale tags, plus numbering
system overrides and invalid inputs. Like the bundled QuickJS,
`formatToParts` omits non-ASCII digit runs even when `format` displays
them. Joining the parts can therefore lose digits.

The [plural rules comparison](tests/intl_plural.js) covers 14 locale tags,
both plural types, all nine rounding modes, range validation, BigInt and
decimal strings. The bundled QuickJS reports ordinal category names but
uses the same selection rules for both types. Valid ranges return
`"other"`. BloodJS follows those behaviors. The category list in
`resolvedOptions()` can therefore include categories that `select()`
never returns.

The [locale comparison](tests/intl_locale.js) exercises tag parsing,
option overrides, variants, Unicode extensions and invalid inputs.
The generator's `--check-locales` mode compares canonical tags, maximized
and minimized forms, and text direction for every one of the 7,788 likely
subtag keys in the bundled data. Alias handling and extension validation
are partial. Locale preference methods such as `getWeekInfo()` and
`getTimeZones()` remain unimplemented.

The [segmenter comparison](tests/intl_segmenter.js) checks grapheme,
word and sentence iteration plus `containing()` at every UTF-16 position
in 12 strings. The bundled QuickJS groups consecutive regional indicators
together and treats nonempty sentence input as a single segment. Word
lookup isolates lone surrogates while word iteration can group them
with neighboring letters. BloodJS follows these rules.

The [display name comparison](tests/intl_display.js) checks all six name
types, region styles, code validation, fallback options, canonical locale
lists and the six `Intl.supportedValuesOf()` keys. The generator's
`--check-locales` mode also compares 2,982 display name lookups with
QuickJS. The bundled data includes English and French labels. For other
locales both engines return the code or `undefined` according to `fallback`.

The [duration comparison](tests/intl_duration.js) checks 448 formatted
strings and their part arrays across 16 locales and four styles. Additional
cases cover individual unit styles, regional separators, ISO 8601 strings,
mixed signs, invalid inputs and nanosecond precision. The bundled engine
uses Latin digits in duration parts even when the formatted string uses
a different numbering system. The formatter follows that behavior.

The bundled QuickJS applies an explicit maximum fraction digit count to
rounding and an explicit minimum to padding even if the minimum exceeds the
maximum. It also reports `trailingZeroDisplay: "stripIfInteger"` while retaining
minimum fraction padding. BloodJS follows those behaviors for compatibility.

The Unicode generator checks all 874 property aliases on sample text against
QuickJS. This covers character properties. Unicode properties of strings
such as `RGI_Emoji` remain unsupported.

Each probe exercises one example. Each upstream file contains many checks
and can stop at the first error. Neither count estimates the percentage of
JavaScript behavior that matches QuickJS.

## Upstream results

| Test file | BloodJS result |
| --- | --- |
| [test_bigint.js](../tests/test_bigint.js) | Passed |
| [test_language.js](../tests/test_language.js) | Passed |
| [test_builtin.js](../tests/test_builtin.js) | Passed with `--std --max-steps 16000000` |
| [test_closure.js](../tests/test_closure.js) | Passed |
| [test_loop.js](../tests/test_loop.js) | Passed |
| [test_intl.js](../tests/test_intl.js) | Passed with QuickJS `--experimental` |

## Test262 Set results

The [runner](test262_runner.py) uses the official harness from
[Test262 revision 3bdf15a](https://github.com/tc39/test262/tree/3bdf15a6e251c469fea90cc613486b84272785a7/test/built-ins/Set).
The 384 files yield 766 scenarios after applying strict-mode flags. Each
scenario runs in a separate process with a five-second timeout. No feature
filter was applied. Both engines skipped `proto-from-ctor-realm.js` in both
modes because the runner lacks the `$262.createRealm` host hook.

| Engine | Mode | Passed | Failed | Skipped | Timed out |
| --- | --- | ---: | ---: | ---: | ---: |
| BloodJS at `0fcee27` | Default | 193 | 189 | 1 | 0 |
| BloodJS at `0fcee27` | Strict | 194 | 188 | 1 | 0 |
| BloodJS with Set methods | Default | 381 | 1 | 1 | 0 |
| BloodJS with Set methods | Strict | 381 | 1 | 1 | 0 |
| QuickJS | Default | 382 | 0 | 1 | 0 |
| QuickJS | Strict | 382 | 0 | 1 | 0 |

All 372 scenarios under the seven new Set method directories pass.
Both remaining failures are in `valid-values.js`, which constructs
`BigInt64Array` and `BigUint64Array` before checking Set membership.

To reproduce from the repository root, build both engines and install
PyYAML in your Python environment. The runner exits nonzero on failures
or timeouts and records the failing paths and diagnostics in JSON.
It supports synchronous positive scripts and skips negative tests, modules,
async tests, raw scripts and tests requiring unsupported host hooks.

```sh
make qjs blood-release
git clone --filter=blob:none --sparse https://github.com/tc39/test262.git /tmp/bloodjs-test262
git -C /tmp/bloodjs-test262 sparse-checkout set harness test/built-ins/Set
git -C /tmp/bloodjs-test262 checkout 3bdf15a6e251c469fea90cc613486b84272785a7
python3 blood/test262_runner.py /tmp/bloodjs-test262 --engine ./qjs --report /tmp/qjs-set.json
python3 blood/test262_runner.py /tmp/bloodjs-test262 --report /tmp/bloodjs-set.json
```

## Roadmap

1. Expand Test262 coverage beyond Set and add support for negative tests.
2. Use failures to prioritize ECMAScript work. Known gaps include computed
   class fields, destructuring targets, iterator helpers, BigInt typed
   arrays, shared memory, strict mode, coercion and prototype behavior.
3. Track QuickJS-specific compatibility separately. Cover the `std` and `os`
   host modules and the C embedding API with dedicated integration tests.
4. Repeat the performance and binary size comparison under the same build
   conditions and prioritize measured bottlenecks.

## Reproduce the checks

From the repository root with the Blood toolchain on PATH and the Muon JS
fixtures in `../muon-js`, run the following commands.

```sh
make blood-test blood-muon-test
make blood-release
python3 blood/compare.py ../muon-js
python3 -B blood/feature_probes.py
python3 blood/generate_unicode.py --check
python3 blood/generate_intl.py --check-locales
(cd blood && blood test --release && blood test --asan)
```

Inspect the six upstream result rows even when the probe script exits
successfully. Each row reports the QuickJS exit code, the BloodJS exit code
and the first BloodJS diagnostic.
