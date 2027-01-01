# QuickJS and BloodJS at 36d7b06

BloodJS launched about 0.24 ms sooner on an empty script. QuickJS finished
every nontrivial workload sooner and covers substantially more JavaScript.
The size advantage for BloodJS depends heavily on which optional QuickJS
features are included.

## Compatibility

The [regression comparison](compare.py) matched QuickJS on 117/117 scripts,
including the local module examples, Muon integration tests and selected
Muon fixture functions. These cases focus on implemented behavior.

The [broader probes](feature_probes.py) matched on 23/47 examples. Each
example runs in isolation and checks exit status and stdout against QuickJS.
Each feature gets one example regardless of complexity. This sample includes
known gaps and cannot estimate a percentage of ECMAScript conformance.
Test262 was unavailable in this checkout.

| Area | Matched | Passing examples | Failing examples |
|---|---:|---|---|
| Syntax | 4/10 | optional chaining, logical assignment, for-of, try/finally | template literals, destructuring, array spread, rest parameters, default parameters, BigInt |
| Functions and classes | 6/9 | closure, bind, Function, inheritance, getters, generator | eval, hoisting, private fields |
| Objects and collections | 3/13 | map/reduce, toSorted, Object.keys | Object.defineProperty, Object.assign, Map, Set, WeakMap, Symbol, Proxy, Reflect, typed arrays, DataView |
| Strings, numbers and dates | 5/9 | UTF-16, regexp captures, JSON, toFixed, Math.imul | normalization, lookbehind, named captures, Date |
| Async | 5/6 | async/await, async generator, Promise.all, Promise.allSettled, Promise.race | Promise.any |

QuickJS passed these six complete upstream files with the Makefile's flags.
BloodJS stopped at the first error in each file. These are file-level
results, so the number of individual passing assertions is unknown.

| File in tests/ | First BloodJS failure |
|---|---|
| test_language.js | Non-ASCII identifier, line 675 |
| test_builtin.js | RegExp literal `/a{1+/`, line 847 |
| test_closure.js | Named function expression, line 76 |
| test_loop.js | Initialized variable in a for-in header, line 144 |
| test_bigint.js | Hexadecimal BigInt literal, line 93 |
| test_intl.js | Missing Date constructor, line 71 |

QuickJS also provides an interactive shell, bytecode compiler, native C API
and optional std/os modules. BloodJS has a Blood embedding API and a script
and module CLI. Its default script budget is one million VM instructions.
The timings below stay within that limit.

## Executable sizes

Both are native arm64 Mach-O CLIs linked against libSystem. Numbers are file
bytes, excluding build intermediates, libraries and debug bundles. The last
column uses macOS strip -x on separate copies to remove local symbols.
Rewriting the nearly stripped Blood executable added 44 bytes.

| Build | As built | After strip -x |
|---|---:|---:|
| QuickJS default | 2,308,560 | 1,993,696 |
| QuickJS without Temporal and Intl | 1,250,864 | 1,017,776 |
| BloodJS release | 946,980 | 947,024 |

BloodJS is 59.0% smaller than the default build and 24.3% smaller than the
reduced QuickJS build. After stripping, these differences are 52.5% and
7.0%. The default QuickJS executable includes Temporal and Intl code even
though using those APIs requires --experimental. The reduced build still
supports many more features than BloodJS.

## Wall time

Clean builds from the same commit on macOS 27.3.1 arm64. QuickJS 2026-06-04
used Apple clang 21.0.0 with the default -O2 flags. Blood 0.0.28 used
--release. All timing comparisons use the default QuickJS build.

Each sample runs the same source using -e in a new process, including
launch, parsing, execution, captured output and exit. The harness checks
output equality, alternates engine order, discards three warmups per case
and reports the median of 101 samples. Filesystem caches were warm.
Ratios above 1 mean BloodJS took longer. The first run follows.

| Workload | QuickJS ms | BloodJS ms | BloodJS / QuickJS |
|---|---:|---:|---:|
| Empty script | 2.090 | 1.857 | 0.89× |
| Print 42 | 2.064 | 1.838 | 0.89× |
| Integer sum (30k) | 2.426 | 11.819 | 4.87× |
| Property updates (10k) | 2.250 | 6.136 | 2.73× |
| Function calls (10k) | 2.321 | 8.565 | 3.69× |
| Recursive fib(18) | 2.221 | 5.303 | 2.39× |
| Array map/reduce (2k) | 2.258 | 4.121 | 1.83× |
| JSON round trips (1k) | 2.971 | 4.566 | 1.54× |
| RegExp tests (2k) | 2.319 | 3.539 | 1.53× |
| Promise chain (500) | 2.310 | 2.837 | 1.23× |

A second independent run gave similar end-to-end ratios. For example,
integer summation took 4.94× and function calls took 3.62×.

### Estimated incremental cost

The [benchmark](benchmark.py) also pairs each loop with a zero-iteration
version of the same script and takes the median within-pair difference.
This approximates how much work the loop adds, including allocation and
cleanup. The table shows both runs in milliseconds. QuickJS differences
below 0.2 ms are particularly sensitive to launch noise. Avoid using these
differences as precise VM speed ratios.

| Workload | QuickJS runs 1 / 2 | BloodJS runs 1 / 2 |
|---|---:|---:|
| Integer sum (30k) | 0.186 / 0.169 | 9.868 / 9.875 |
| Property updates (10k) | 0.091 / 0.034 | 4.209 / 4.229 |
| Function calls (10k) | 0.124 / 0.123 | 6.622 / 6.587 |
| Array map/reduce (2k) | 0.130 / 0.127 | 2.197 / 2.193 |
| JSON round trips (1k) | 0.740 / 0.753 | 2.587 / 2.594 |
| RegExp tests (2k) | 0.182 / 0.204 | 1.655 / 1.648 |
| Promise chain (500) | 0.143 / 0.176 | 0.882 / 0.888 |

## Suggested follow-up work

| Priority | Work | How to check progress |
|---|---|---|
| P0 | Profile instruction dispatch, local variable access, call frames and value copying before choosing optimizations. | Repeat the integer loop and function call benchmarks against this baseline. |
| P1 | Support named function expressions, Unicode identifiers and function hoisting. | Rerun the upstream closure and language tests and record the next failures. |
| P1 | Add template literals, destructuring, spread, rest and default parameters. | Rerun the syntax probes. |
| P1 | Implement Map, Set, Symbol and iterator protocols. | Expand the collection probes to exercise iteration. |
| P2 | Add typed arrays, ArrayBuffer, DataView, Date, BigInt and more RegExp syntax. | Run the corresponding probes and upstream tests. |
| P2 | Integrate Test262 alongside feature development. | Track passes, failures and skipped tests against a pinned suite revision. |
| P3 | Add an interactive REPL and bytecode serialization. | Test interactive sessions and bytecode round trips. |

## Reproduce from the repository root

Use a clean checkout for each QuickJS configuration because changing
preprocessor flags can leave stale object files. Paths embedded by the
linker can change the exact byte count.

```sh
make qjs blood-release
python3 blood/compare.py ../muon-js
python3 blood/feature_probes.py
python3 blood/benchmark.py --runs 101
strip -x -o /tmp/qjs.stripped qjs
strip -x -o /tmp/bloodjs.stripped blood/bloodjs
wc -c qjs blood/bloodjs /tmp/qjs.stripped /tmp/bloodjs.stripped

# In a separate clean source tree
make CONFIG_TEMPORAL_INTL= qjs
strip -x -o /tmp/qjs-small.stripped qjs
wc -c qjs /tmp/qjs-small.stripped
```
