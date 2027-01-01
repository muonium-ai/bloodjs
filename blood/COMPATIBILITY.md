# BloodJS compatibility with QuickJS

BloodJS matched QuickJS on all 47 selected probes and 184 comparison
scripts. **Full functional parity remains open.** Two of
the six upstream test files still fail, and Test262 coverage is unmeasured.

The [earlier comparison](COMPARISON.md) records compatibility, performance
and binary size at `36d7b06`. Its timing and size measurements apply to that revision.

## Test results

| Check | Result |
| --- | --- |
| [Selected feature probes](feature_probes.py) | 47/47 matched |
| [Comparison scripts](compare.py), including Muon JS fixtures | 184/184 matched |
| BloodJS internal tests | 273/273 passed in each of development, release and AddressSanitizer builds |
| Complete upstream QuickJS test files exercised | 4/6 passed |
| ECMAScript Test262 | Unmeasured |

The comparison scripts include 14 functions extracted from the upstream
language file. Running them separately covers tagged templates, function
parameters and names, class and constructor behavior, numeric literals,
optional calls, arrow parsing, `delete`, global property descriptors and both
synchronous and asynchronous resource management. The runner also executes the complete
language file, including boxed primitive equality and parameter scope checks.

The comparison runner also checks 20 complete functions from the built-in
suite independently, including `test_function()`, `test_array()`, `test_math()`,
`test_eval()`, `test_regexp()`, `test_json()`, `test_map()` and
`test_line_column_numbers()`. The last of these runs separately because the
full suite exhausts its instruction budget before reaching it.
Both engines run the built-in file and its isolated weak collection tests
with `--std`. The isolated `test_weak_map()`, `test_weak_map_cycles()` and
`test_weak_ref()` checks pass. A separate [weak reference script](tests/weak.js)
compares registration, cancellation and cleanup output with QuickJS.
The isolated `test_finalization_registry()` and `test_generator()` checks also
pass. The [timer comparison](tests/timers.js) checks callback order, cancellation
and delayed promises. The runner treats stderr from either engine in `--std`
mode as a failure so exceptions in asynchronous assertions are visible.

The Unicode generator checks all 874 property aliases on sample text against
QuickJS. This covers character properties. Unicode properties of strings
such as `RGI_Emoji` remain unsupported.

Each probe exercises one example. Each upstream file contains many checks
and can stop at the first error. Neither count estimates the percentage of
JavaScript behavior that matches QuickJS.

## Upstream results and first failures

| Test file | BloodJS result |
| --- | --- |
| [test_bigint.js](../tests/test_bigint.js) | Passed |
| [test_language.js](../tests/test_language.js) | Passed |
| [test_builtin.js](../tests/test_builtin.js) | Instruction limit in `rope_concat()` while building a 100,000-character string |
| [test_closure.js](../tests/test_closure.js) | Passed |
| [test_loop.js](../tests/test_loop.js) | Passed |
| [test_intl.js](../tests/test_intl.js) | `Intl` is undefined at byte 2129 |

These are the first observed errors. Rerun each file after fixing a failure
to uncover any remaining cases.

## Roadmap

1. **Pass all six upstream files.** Next address large string concatenation,
   indexed reads and the instruction budget in the built-in suite, plus `Intl`.
2. Establish a Test262 baseline. Record the suite revision, enabled features,
   passes, failures, skips and timeouts so future runs are comparable.
3. Use failures to prioritize ECMAScript work. Known gaps include computed
   class members, destructuring targets, iterator helpers, BigInt typed
   arrays, shared memory, strict mode, coercion and prototype behavior.
4. Track QuickJS-specific compatibility separately. Cover the `std` and `os`
   host modules and the C embedding API with dedicated integration tests.
5. Repeat the performance and binary size comparison under the same build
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
(cd blood && blood test --release && blood test --asan)
```

Inspect the six upstream result rows even when the probe script exits
successfully. Each row reports the QuickJS exit code, the BloodJS exit code
and the first BloodJS diagnostic.
