# Test262 after numeric separators, BigInt views and syntax checks

BloodJS gained **4,928 passing scenarios** over the [baseline](TEST262.md)
at `9673b43`. Every previous pass still passed. The pass rate rose by
**4.78 percentage points** on the same 103,010 attempted scenarios.

| BloodJS | Passed | Failed | Skipped | Timeouts | Crashes | Pass rate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline | 62,042 | 40,968 | 960 | 0 | 0 | 60.23% |
| Updated | 66,970 | 36,040 | 960 | 0 | 0 | 65.01% |

Against the saved QuickJS run, both engines passed 66,879 scenarios.
QuickJS alone passed 35,271 and BloodJS alone passed 91.

## Where the changes helped

These groups overlap. Feature rows use Test262 metadata, directory rows use
path prefixes, and the parse row counts negative tests by expected phase.

| Group | Attempted | Baseline passes | Updated passes | Gain |
| --- | ---: | ---: | ---: | ---: |
| Numeric separator feature | 318 | 218 | 318 | +100 |
| Both BigInt and TypedArray features | 1,661 | 0 | 1,209 | +1,209 |
| Expected parse errors | 8,965 | 6,655 | 8,674 | +2,019 |
| `built-ins/TypedArray` | 2,890 | 664 | 1,954 | +1,290 |
| `built-ins/TypedArrayConstructors` | 1,406 | 461 | 1,262 | +801 |
| `built-ins/DataView` | 1,116 | 650 | 866 | +216 |
| `built-ins/Set` | 764 | 762 | 764 | +2 |
| `language/block-scope` | 287 | 96 | 287 | +191 |
| `language/identifiers` | 535 | 318 | 535 | +217 |
| `language/statements` | 18,234 | 14,269 | 15,127 | +858 |
| `language/expressions` | 21,539 | 18,321 | 19,127 | +806 |
| `intl402` | 6,850 | 1,366 | 1,572 | +206 |

- The lexer recognizes separators within digit runs and rejects invalid
  placements. All 6,028 earlier failures loading `temporalHelpers.js` and
  `testIntl.js` cleared. Of those scenarios, 202 passed and 5,826 still failed
  after loading the harness. Temporal remains a major gap.
- BigInt views preserve 64-bit values, support signed and unsigned access
  to shared bytes and honor DataView byte order. Shared typed array methods
  and constructor changes also benefit Number views. Resizable buffers,
  shared memory and some species behavior remain open.
- The compiler checks declaration conflicts, restricted statement positions,
  strict bindings, parameters and duplicate prototype setters. It also
  hoists `var` bindings. A negative parse pass confirms the expected error
  class and phase. It cannot identify which grammar rule caused rejection.

## Reproduce

Run the [baseline procedure](TEST262.md#reproduce) at `9673b43` and save
its BloodJS report as `/tmp/bloodjs-before.json`. In the updated checkout,
use the same pinned suite (`3bdf15a6e251c469fea90cc613486b84272785a7`),
eight workers and five seconds per scenario. Run each command separately.
The runner exits with status 1 when scenarios fail. The comparator checks
the revision, timeout, scenario keys and skip decisions.

```sh
make blood-release
python3 -B blood/test262_runner.py test262 --jobs 8 --timeout 5 --report .obj/bloodjs-updated-results.json
python3 -B blood/test262_compare.py .obj/bloodjs-updated-results.json /tmp/bloodjs-before.json
```
