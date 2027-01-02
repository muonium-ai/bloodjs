# Test262 after iterator helpers and BigInt boxing

BloodJS gained **1,860 passing scenarios** over [the previous baseline](TEST262_ARRAYS.md)
at `d94caa3`. The pass rate rose by 1.81 percentage points. Every
previously passing scenario still passed when matched by file and mode.

| Revision | Passed | Failed | Skipped | Timeouts | Crashes | Passed / attempted |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Previous | 72,574 | 30,436 | 960 | 0 | 0 | 70.45% |
| Updated | 74,434 | 28,576 | 960 | 0 | 0 | 72.26% |

Both runs used the same [pinned suite](https://github.com/tc39/test262/tree/3bdf15a6e251c469fea90cc613486b84272785a7),
54,111 files and 103,010 attempted scenarios. The saved QuickJS run passed
102,150 scenarios. Both engines passed 74,343, QuickJS alone passed
27,807 and BloodJS alone passed 91.

## Selected directories

| Directory | Attempted | Previous passes | Updated passes | Gain |
| --- | ---: | ---: | ---: | ---: |
| `built-ins/Iterator` | 1,444 | 26 | 1,436 | +1,410 |
| `built-ins/AsyncIteratorPrototype` | 26 | 0 | 26 | +26 |
| `built-ins/ArrayIteratorPrototype` | 48 | 34 | 40 | +6 |
| `built-ins/StringIteratorPrototype` | 14 | 12 | 14 | +2 |
| `built-ins/MapIteratorPrototype` | 22 | 20 | 22 | +2 |
| `built-ins/SetIteratorPrototype` | 22 | 20 | 22 | +2 |
| `built-ins/BigInt` | 152 | 134 | 146 | +12 |
| `built-ins/JSON` | 328 | 250 | 254 | +4 |
| `language/expressions` | 21,539 | 19,366 | 19,432 | +66 |
| `staging/sm/Iterator` | 320 | 12 | 320 | +308 |

The previous run already passed 26 of the 1,444 attempted scenarios in
`built-ins/Iterator`. The update adds 1,410 passes there. The separate
`staging/sm/Iterator` directory exercises additional iterator behavior.
Boxing BigInts through `Object` also improves arithmetic and bitwise
expressions that must convert an object to a primitive before evaluation.

The [comparison fixture](tests/iterator_helpers.js) exercises lazy transforms,
early closure, callback reentrancy, grouped and joint iteration, iterator
brands and boxed BigInts. As in QuickJS, the iterator returned by an
`Intl.Segmenter` segments object exposes `next` without inheriting the
synchronous iterator helpers.

## Instruction limit

The main run kept the [original limits](TEST262.md#how-scenarios-run).
Eight scenarios in `built-ins/Iterator` exceeded the one-million-step budget.
They cover `basic-longest.js` and `basic-shortest.js` for both `zip` and
`zipKeyed` in default and strict modes. All eight passed in a separate retry
with 16 million steps and the same five-second timeout. The table counts
them as failures. Two realm-dependent scenarios remained skipped.

## Reproduce

Build each revision with `make blood-release`. Run the first command from
the previous checkout and the remaining commands from the updated checkout.
Run each command separately because the runner exits with status 1 when
conformance failures remain.

```sh
python3 -B blood/test262_runner.py test262 --jobs 8 --timeout 5 --report /tmp/bloodjs-d94caa3.json
python3 -B blood/test262_runner.py test262 --jobs 8 --timeout 5 --report .obj/bloodjs-iterator-results.json
python3 -B blood/test262_compare.py .obj/bloodjs-iterator-results.json /tmp/bloodjs-d94caa3.json
```
