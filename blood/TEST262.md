# Test262 baseline for BloodJS and QuickJS

See [the follow-up measurements](TEST262_PROGRESS.md) for changes since this baseline.

The full [pinned Test262 tree](https://github.com/tc39/test262/tree/3bdf15a6e251c469fea90cc613486b84272785a7/test)
contains **54,111 test files** after excluding fixtures. These produced
103,970 scenarios. Both hosts skipped 960 scenarios, leaving 103,010 attempted
on each engine. This includes staging proposals and harness self-tests.

| Host | Passed | Failed | Timed out | Crashed | Passed / attempted |
| --- | ---: | ---: | ---: | ---: | ---: |
| BloodJS | 62,042 | 40,968 | 0 | 0 | 60.23% |
| QuickJS | 102,150 | 842 | 18 | 0 | 99.17% |

The hosts agreed on 61,951 passes. QuickJS alone passed 40,199 scenarios,
BloodJS alone passed 91, and neither passed 769. A pass on one host can
reflect unsupported features, differences in test helpers or budget limits
on the other. The BloodJS-only passes deserve individual review.

The run used macOS ARM64, Blood 0.0.28, QuickJS 2026-06-04, PyYAML 6.0.3,
eight workers per engine and a five-second wall-clock timeout per scenario.
The engine sources were based on `fb8aeea` with the test hosts in this change.
All 18 QuickJS timeouts were in `staging/sm/Date`. A separate 30-second
retry passed both modes of `two-digit-years.js`. The 16 scenarios for
`dst-offset-caching` still timed out. The table keeps the original budget.

## By directory

| Directory | Attempted | BloodJS passes | QuickJS passes | QuickJS-only passes |
| --- | ---: | ---: | ---: | ---: |
| annexB | 1,250 | 489 | 1,249 | 760 |
| built-ins | 47,120 | 21,924 | 46,946 | 25,022 |
| harness | 232 | 222 | 232 | 10 |
| intl402 | 6,850 | 1,366 | 6,848 | 5,482 |
| language | 44,957 | 36,601 | 44,340 | 7,820 |
| staging | 2,601 | 1,440 | 2,535 | 1,105 |

## By execution mode

| Mode | Attempted | Skipped | BloodJS passes | QuickJS passes |
| --- | ---: | ---: | ---: | ---: |
| Default | 52,059 | 492 | 31,307 | 51,673 |
| Strict | 50,085 | 457 | 30,073 | 49,726 |
| Module | 836 | 11 | 645 | 721 |
| Raw | 30 | 0 | 17 | 30 |

Across these modes, 10,822 attempted scenarios were async. BloodJS passed
8,633 and QuickJS passed 10,590. For negative scenarios the pass counts were
6,655 vs. 8,965 out of 8,965 parse cases, 25 vs. 25 out of 34 resolution
cases and 43 vs. 65 out of 66 runtime cases.

The shared skip list contains 549 realm cases, 224 agent cases, 84 IsHTMLDDA
cases, 44 evalScript cases, 26 GC cases, 18 CanBlock cases, 13 abstract
module source cases and 2 requiring both realms and GC.

## Priorities at the baseline

1. **Numeric separators.** BloodJS rejects `1_000` and `1_000n`. The parser
   stopped at numeric separators in
   [temporalHelpers.js](https://github.com/tc39/test262/blob/3bdf15a6e251c469fea90cc613486b84272785a7/harness/temporalHelpers.js#L916)
   in 5,656 scenarios and
   [testIntl.js](https://github.com/tc39/test262/blob/3bdf15a6e251c469fea90cc613486b84272785a7/harness/testIntl.js#L2602)
   in 372. These 6,028 failures happened before the test body. Fixing the
   parser would expose the underlying results, including missing Temporal APIs.
2. **Syntax validation.** BloodJS accepted 2,310 programs that the suite
   expects to fail during parsing. Start with expressions and statements.
3. **Built-ins.** The two Temporal directories account for 13,398 QuickJS-only
   passes. Other large gaps include Array (3,057), TypedArray (2,224),
   RegExp (2,016) and Iterator (1,418). Investigate BigInt views and
   native function descriptors across directories.
4. **Resource limits.** BloodJS reported 1,021 instruction-limit failures
   and 8 RegExp work-limit failures. Measure them separately at higher
   budgets before treating them as semantic differences.

These categories overlap. Their counts cannot be added to predict gains.

## Reproduce

Use the Blood toolchain, a C compiler, Make, Git, Python 3.10+ and PyYAML.
Run `make blood-test262 TEST262_JOBS=8` from the repository root if the
pinned suite is already present in `test262/`. For a fresh clone use the
setup below. Use a trusted checkout. Each engine process
executes local code and the runner provides no OS sandbox.

```sh
git clone --filter=blob:none --sparse https://github.com/tc39/test262.git test262
git -C test262 checkout 3bdf15a6e251c469fea90cc613486b84272785a7
git -C test262 sparse-checkout set harness test
make blood-test262 TEST262_JOBS=8
```

The combined target builds both release hosts, checks the infrastructure,
runs each host, and prints a comparison. It exits nonzero for failures,
crashes or timeouts after collecting both reports. Set `TEST262_DIR` to
use an existing checkout. The runner checks that the selected files and
harness match the checkout and rejects incomplete sparse selections.
To isolate an area or a single file, set
`TEST262_SCOPE` to its path under `test/`. Each run replaces the two
local JSON files in `.obj/`. Save copies before starting another run.

```sh
make blood-test262 TEST262_SCOPE=built-ins/Set
make blood-test262 TEST262_SCOPE=language/module-code/instn-star-err-not-found.js
```

To run the hosts independently, build them with `make blood-test262-check`.
The following commands are separate steps. A single runner returns 1 for
a completed run with failing scenarios. A comparison accepts only matching
suite revisions, timeouts, scenario keys and skip decisions.

```sh
python3 -B blood/test262_runner.py test262 --jobs 8 --report /tmp/bloodjs.json
python3 -B blood/test262_runner.py test262 --jobs 8 --engine .obj/qjs-test262 --report /tmp/quickjs.json
python3 -B blood/test262_compare.py /tmp/bloodjs.json /tmp/quickjs.json
```

The comparator also accepts two BloodJS reports. Put the new report first
to see gains under **Current only** and regressions under **Reference only**.
Each JSON report records the engine path and SHA-256 digest, suite revision,
scope, timeout, parallelism, and per-scenario path, mode, features, phase,
async flag, status and diagnostic. Compare paths and modes together.

## How scenarios run

- [The runner](test262_runner.py) reads official YAML metadata and excludes
  `_FIXTURE.js` dependencies from enumeration. Ordinary scripts run in
  default and strict mode unless `noStrict` or `onlyStrict` limits them.
  Modules run once as modules. Raw tests run once without the harness.
- Every scenario runs in a fresh process with its original path. Both
  hosts load `sta.js`, `assert.js` and requested includes as separate
  global scripts. Async cases load `doneprintHandle.js` and require exactly
  one success marker and no failure marker. The runner rejects nonzero
  exits or unexpected stderr for positive tests.
- Negative tests must report the expected exception type and phase.
  Parse negatives compile without evaluating the test. Module linking
  errors are distinguished from evaluation errors. A parser rejection may
  still pass a syntax-negative test for a different underlying reason.
  Signals and timeouts cannot satisfy a negative expectation.
- [BloodJS](test262_host.blood) uses the normal script compiler, module
  graph and job queue. The instruction budget is one million steps.
  [QuickJS](test262_quickjs.c) uses the repository's engine objects,
  including Intl and Temporal in the default build, with a 512 MiB heap
  limit. The hosts use different resource limits. This run measures
  observable test outcomes, not speed.
- The [detach shim](test262_detach.js) uses the captured ArrayBuffer
  transfer intrinsic. The runner conservatively skips references to other
  `$262` hooks, agent helpers and explicit CanBlock modes on both engines.
  Unsupported JavaScript features otherwise stay in the run. A failure in
  a harness include counts as a failure and can affect many directories.
- Staging and harness tests are included. A passing test may exercise
  conditional branches only when the engine supports a particular feature.
  These figures are specific to this checkout, host configuration and test
  selection. They do not establish a percentage of ECMAScript implemented.
