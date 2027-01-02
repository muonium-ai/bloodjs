# Test262 after Array, resizable buffer and function compatibility changes

BloodJS passed **5,604 more scenarios** than [the previous run](TEST262_PROGRESS.md)
at `6aa2206`, gaining **5.44 percentage points**. All 66,970 previous
passes still passed. The comparison matched each path and execution mode and
checked for identical skips on the [pinned suite](https://github.com/tc39/test262/tree/3bdf15a6e251c469fea90cc613486b84272785a7).

| BloodJS | Passed | Failed | Skipped | Timeouts | Crashes | Pass rate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Previous | 66,970 | 36,040 | 960 | 0 | 0 | 65.01% |
| Updated | 72,574 | 30,436 | 960 | 0 | 0 | 70.45% |

Both runs covered 54,111 files and 103,010 attempted scenarios. Against the
saved QuickJS run, both engines passed 72,483 scenarios, QuickJS alone passed
29,667 and BloodJS alone passed 91. These figures measure test outcomes
under the [host limits](TEST262.md#how-scenarios-run).

## Selected results

The last three groups overlap the directory rows. Their gains cannot be added
to the directory totals.

| Group | Attempted | Previous passes | Updated passes | Gain |
| --- | ---: | ---: | ---: | ---: |
| `built-ins/Array` | 6,107 | 3,048 | 5,773 | +2,725 |
| `built-ins/ArrayBuffer` | 442 | 176 | 332 | +156 |
| `built-ins/TypedArray` | 2,890 | 1,954 | 2,408 | +454 |
| `built-ins/DataView` | 1,116 | 866 | 932 | +66 |
| `built-ins/Date` | 1,222 | 920 | 1,096 | +176 |
| `built-ins/Math` | 654 | 278 | 416 | +138 |
| `built-ins/String` | 2,467 | 1,779 | 1,989 | +210 |
| `built-ins/Object` | 6,807 | 6,178 | 6,384 | +206 |
| `built-ins/Reflect` | 306 | 250 | 302 | +52 |
| `built-ins/Map` | 408 | 276 | 322 | +46 |
| `built-ins/Promise` | 1,464 | 726 | 782 | +56 |
| `language/expressions` | 21,539 | 19,127 | 19,366 | +239 |
| `language/statements` | 18,234 | 15,127 | 15,409 | +282 |
| `intl402` | 6,850 | 1,572 | 1,802 | +230 |
| Resizable ArrayBuffer feature | 960 | 34 | 734 | +700 |
| Files named `name.js` or `length.js` | 2,886 | 374 | 1,690 | +1,316 |
| Earlier “Expected object target” failures | 1,522 | 0 | 1,044 | +1,044 |

The [comparison fixture](tests/array_intrinsics.js) checks built-in descriptors,
borrowed Array methods, proxy access, custom species, spreadability and class
names. Remaining gaps include Array subclasses, async factory paths such as
`Array.fromAsync`, and locale-sensitive formatting.

The [resize fixture](tests/resizable_buffer.js) covers growth, shrinkage,
zero-filled regrowth, fixed and length-tracking views, and transfer. One
observed difference has a separate [BloodJS assertion](binary_tests.blood).
After transferring a resizable buffer with a maximum of 24 bytes, QuickJS
2026-06-04 reports 24 for the detached source's `maxByteLength`. BloodJS
returns zero following the detached-buffer rule in the pinned suite.
The comparison fixture checks the destination maximum and source detachment
separately. The 16 MiB allocation cap still applies to the requested maximum.

## Reproduce

Build each revision with `make blood-release` and run the corresponding
command from its repository root. Use the same Test262 checkout for both.
The runner exits with status 1 when conformance failures remain. Run the
comparison separately after both JSON files have been written.

```sh
# At 6aa2206
python3 -B blood/test262_runner.py test262 --jobs 8 --timeout 5 --report /tmp/bloodjs-6aa2206.json

# At the updated revision
python3 -B blood/test262_runner.py test262 --jobs 8 --timeout 5 --report .obj/bloodjs-arrays-verified.json
python3 -B blood/test262_compare.py .obj/bloodjs-arrays-verified.json /tmp/bloodjs-6aa2206.json
```
