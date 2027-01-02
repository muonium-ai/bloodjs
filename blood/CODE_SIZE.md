# QuickJS and BloodJS source line counts

At [commit 16124d1](https://github.com/muonium-ai/bloodjs/commit/16124d1fc8a36a0451f9d602e0e779516ebf3aba),
BloodJS had **13,283 engine and runtime lines**, about 12.3% of QuickJS's
108,377 lines. The count includes each engine's command-line interpreter.

## Tracked source files

| Metric | QuickJS (C and headers) | BloodJS (Blood) |
| --- | ---: | ---: |
| Files | 64 | 109 |
| Blank lines | 10,130 | 1,075 |
| Comment lines | 7,329 | 400 |
| Lines of code | 159,743 | 16,914 |
| Total physical lines | 177,202 | 18,389 |

## Breakdown excluding comments and blank lines

| Category | QuickJS | BloodJS |
| --- | ---: | ---: |
| Engine and runtime | 108,377 | 13,283 |
| Generated data | 43,805 | 1,441 |
| Tests, tools and supporting files | 7,561 | 2,190 |
| **Total** | **159,743** | **16,914** |

| Scope | C lines per Blood line | Fewer lines in Blood |
| --- | ---: | ---: |
| All counted files | 9.44 | 89.4% |
| Engine and runtime | 8.16 | 87.7% |

Generated tables use different layouts. BloodJS stores some Unicode data in
very long string literals, so the engine-only comparison is more informative.
BloodJS matched QuickJS on [207 comparison scripts](COMPATIBILITY.md) at
this revision. Feature coverage remains incomplete. These figures measure
source length, not binary size or functional equivalence.

## Counting rules

Only tracked `.c`, `.h` and `.blood` files count. JavaScript fixtures,
Python tools and external dependencies are outside the totals.

- Generated C data includes `intl/locale-data.c`, `libunicode-table.h` and
  `temporal/tzdata_generated.c`. Generated Blood data includes
  `blood/intl_data.blood` and `blood/unicode_data.blood`.
- C support files include the counted files under `compat/`, `examples/`,
  `fuzz/` and `tests/`, plus `qjsc.c`, `run-test262.c`, `unicode_gen.c`
  and `unicode_gen_def.h`.
- Blood support files include `blood/*_tests.blood` and `blood/package.blood`.
- All remaining counted files belong to the engine and runtime.

## Reproduce the totals

Run from the repository root at the recorded revision with cloc 2.12.
The custom Blood definition recognizes lines beginning with `//` after
optional whitespace. Add `--by-file` to inspect individual file counts.

```sh
work=$(mktemp -d)
git ls-files '*.c' '*.h' '*.blood' > "$work/files"
cat > "$work/languages" <<'LANG'
Blood
    filter remove_matches ^\s*//
    extension blood
    3rd_gen_scale 1.00
LANG
cloc --read-lang-def="$work/languages" --list-file="$work/files" \
  --force-lang=C,h --skip-uniqueness
```
