"""Regenerate BloodJS's Unicode data from this checkout's QuickJS tables.

Run python3 blood/generate_unicode.py after updating libunicode-table.h.
The temporary C program only exports records. BloodJS needs no C bindings.
"""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent
EXPORT = r'''
#include "libunicode.c"

static void mapping(char kind, unsigned c, unsigned *out, int n) {
    if (!n || (n == 1 && out[0] == c)) return;
    printf("%c %u", kind, c);
    for (int i = 0; i < n; i++) printf(" %u", out[i]);
    putchar('\n');
}

static void ranges(char kind, const char *names) {
    for (; *names; names += strlen(names) + 1) {
        char key[128];
        size_t len = strcspn(names, ",");
        if (len >= sizeof(key)) abort();
        memcpy(key, names, len);
        key[len] = 0;
        CharRange cr;
        cr_init(&cr, NULL, NULL);
        int rc = kind == 'G' ? unicode_general_category(&cr, key)
               : kind == 'B' ? unicode_prop(&cr, key)
               : unicode_script(&cr, key, kind == 'X');
        /* QuickJS excludes some internal properties from RegExp. */
        if (rc == -2) { cr_free(&cr); continue; }
        if (rc) abort();
        printf("R %c %s", kind, names);
        for (int i = 0; i < cr.len; i++) printf(" %u", cr.points[i]);
        putchar('\n');
        cr_free(&cr);
    }
}

int main(void) {
    ranges('G', unicode_gc_name_table);
    ranges('B', unicode_prop_name_table);
    ranges('S', unicode_script_name_table);
    ranges('X', unicode_script_name_table);
    int prev = -1;
    for (unsigned c = 0; c <= 0x10ffff; c++) {
        unsigned out[UNICODE_DECOMP_LEN_MAX];
        for (int mode = 0; mode < 2; mode++) {
            unsigned canonical = lre_canonicalize(c, mode);
            if (canonical != c) printf("F %d %u %u\n", mode, c, canonical);
        }
        int flags = unicode_get_cc(c) | (!!lre_is_cased(c) << 8)
            | (!!lre_is_case_ignorable(c) << 9) | (!!lre_js_is_ident_first(c) << 10)
            | (!!lre_js_is_ident_next(c) << 11);
        if (flags != prev) printf("P %u %d\n", c, flags);
        prev = flags;
        int n = unicode_decomp_char(out, c, 0);
        if (n == 2 && unicode_compose_pair(out[0], out[1]) == c)
            printf("C %u %u %u\n", out[0], out[1], c);
        if (n) mapping('D', c, out, n);
        else mapping('K', c, out, unicode_decomp_char(out, c, 1));
        mapping('U', c, out, lre_case_conv(out, c, 0));
        mapping('L', c, out, lre_case_conv(out, c, 1));
    }
    /* Append folds after the other mappings to keep their pool offsets stable. */
    for (unsigned c = 0; c <= 0x10ffff; c++) {
        unsigned out[UNICODE_DECOMP_LEN_MAX];
        mapping('T', c, out, lre_case_conv(out, c, 2));
    }
}
'''


def records():
    with tempfile.TemporaryDirectory() as directory:
        exe = Path(directory) / "export"
        subprocess.run(["cc", "-O2", "-I.", "-x", "c", "-", "cutils.c", "-lm", "-o", exe],
                       input=EXPORT, text=True, cwd=HERE.parent, check=True)
        return subprocess.check_output([exe], text=True).splitlines()


def pack(n, width=4):
    # Six bits per printable byte, starting at '(' and skipping backslash.
    assert 0 <= n < 64 ** width
    digits = ((n >> (6 * i)) & 63 for i in reversed(range(width)))
    return ''.join(chr(40 + d + (d >= 52)) for d in digits)


def regexp_tables(rows):
    # Each alias points at the same half-open intervals as its long name.
    intervals, names, index = [], [], []
    aliases = {}
    folds = [{}, {}]
    for row in rows:
        if row.startswith("R "):
            _, kind, keys, *points = row.split()
            assert len(points) % 2 == 0
            bounds = pack(len(intervals), 3) + pack(len(points), 3)
            intervals.extend(pack(min(int(point), 0x110000)) for point in points)
            for key in keys.split(","):
                aliases[kind + key] = bounds
        elif row.startswith("F "):
            mode, code, canonical = map(int, row.split()[1:])
            folds[mode].setdefault(canonical, [canonical]).append(code)
    offset = 0
    for key, bounds in sorted(aliases.items()):
        names.append(key)
        index.append(pack(offset, 3) + pack(len(key), 1) + bounds)
        offset += len(key)

    # Link each equivalence class in a cycle for range and complement tests.
    def cycle(groups):
        links = {}
        for group in groups.values():
            links.update(zip(group, group[1:] + group[:1]))
        return [pack(code) + pack(other) for code, other in sorted(links.items())]

    return dict(RX_NAMES=names, RX_INDEX=index, RX_POINTS=intervals,
                RX_LEGACY=cycle(folds[0]), RX_UNICODE=cycle(folds[1]))


def generate(rows):
    props, pairs, pool = [], [], []
    mappings = {"D": [], "U": [], "L": [], "T": []}
    for record in rows:
        if record[0] in "RF":
            continue
        kind, *fields = record.split()
        code, *values = map(int, fields)
        if kind == "P":
            props.append(pack(code) + pack(values[0], 2))
        elif kind == "C":
            pairs.append(pack((code << 21) | values[0], 7) + pack(values[1]))
        else:
            # Singletons are inline. Longer mappings carry a length and offset.
            value = values[0]
            if len(values) > 1:
                assert len(values) < 32 and len(pool) < 65536
                value = 0x200000 | (len(values) << 16) | len(pool)
                pool.extend(map(pack, values))
            if kind == "K":
                kind = "D"
                value |= 0x800000
            mappings[kind].append(pack(code) + pack(value))
    tables = dict(PROPERTIES=props, COMPOSE=sorted(pairs), DECOMPOSE=mappings["D"],
                  UPPER=mappings["U"], LOWER=mappings["L"], FOLD=mappings["T"], EXPANSIONS=pool)
    tables.update(regexp_tables(rows))
    output = ["namespace bloodjs", "", "// Generated by generate_unicode.py from libunicode-table.h.",
              "// QuickJS Unicode data and utilities are covered by ../LICENSE.", ""]
    for name, entries in tables.items():
        output.append(f'const UC_{name}: str = "{"".join(entries)}"')
    return "\n".join(output) + "\n"


def check_properties(rows):
    prefixes = {"G": "gc=", "B": "", "S": "sc=", "X": "scx="}
    keys = []
    for row in rows:
        if row.startswith("R "):
            _, kind, aliases, *_ = row.split()
            keys.extend(prefixes[kind] + alias for alias in sorted(set(aliases.split(","))))
    for start in range(0, len(keys), 30):
        batch = keys[start:start + 30]
        script = 'for (const key of ' + json.dumps(batch) + r''') {
            const re = new RegExp("\\p{"+key+"}","gu");
            print(key, "aſAΩßﾚー🙂Kあ०٣.⺁𐀀あ한中💡".replace(re,"!"));
        }'''
        expected, actual = [
            subprocess.check_output([exe, "-e", script], timeout=15).splitlines()
            for exe in (HERE.parent / "qjs", HERE / "bloodjs")
        ]
        if len(expected) != len(batch) or len(actual) != len(batch):
            raise SystemExit(f"Unexpected output length for {batch[0]}")
        for key, a, b in zip(batch, expected, actual):
            if a != b:
                raise SystemExit(f"{key}: QuickJS {a!r}, BloodJS {b!r}")
    print(f"{len(keys)} Unicode property aliases matched QuickJS on sample text")


def check_mappings(rows):
    # Include algorithmic Hangul syllables as well as every mapping key.
    points = set(range(0xAC00, 0xD7A4))
    points.update(int(row.split()[1]) for row in rows if row[0] in "DLUK")
    points = sorted(points)
    for start in range(0, len(points), 400):
        batch = points[start:start + 400]
        script = 'for (const n of ' + json.dumps(batch) + ''') {
            const c = String.fromCodePoint(n);
            print(JSON.stringify([c.normalize(), c.normalize("NFD"),
                c.normalize("NFKC"), c.normalize("NFKD"), c.toLowerCase(), c.toUpperCase()]));
        }'''
        expected, actual = [
            subprocess.check_output([exe, "-e", script], timeout=15).splitlines()
            for exe in (HERE.parent / "qjs", HERE / "bloodjs")
        ]
        if len(expected) != len(batch) or len(actual) != len(batch):
            raise SystemExit(f"Unexpected output length at U+{batch[0]:04X}")
        for code, a, b in zip(batch, expected, actual):
            if a != b:
                raise SystemExit(f"U+{code:04X}: QuickJS {a!r}, BloodJS {b!r}")
    print(f"{len(points)} Unicode code points matched QuickJS")


def check_folds(rows):
    folds = [list(map(int, row.split()[1:])) for row in rows if row.startswith("T ")]
    for start in range(0, len(folds), 200):
        batch = folds[start:start + 200]
        script = 'const cmp = Intl.Collator("en", {sensitivity:"accent"}).compare;'
        script += 'for (const pair of ' + json.dumps(batch) + """) {
            print(cmp(String.fromCodePoint(pair[0]), String.fromCodePoint(...pair.slice(1))));
        }"""
        expected = subprocess.check_output(
            [HERE.parent / "qjs", "--experimental", "-e", script], timeout=15).splitlines()
        actual = subprocess.check_output([HERE / "bloodjs", "-e", script], timeout=15).splitlines()
        if len(expected) != len(batch) or len(actual) != len(batch):
            raise SystemExit(f"Unexpected output length at U+{batch[0][0]:04X}")
        for pair, a, b in zip(batch, expected, actual):
            if a != b:
                raise SystemExit(f"U+{pair[0]:04X}: QuickJS {a!r}, BloodJS {b!r}")
    print(f"{len(folds)} Unicode case fold comparisons matched QuickJS")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="verify tables and compare built engines")
    target = HERE / "unicode_data.blood"
    rows = records()
    data = generate(rows)
    if parser.parse_args().check:
        if target.read_text(encoding="ascii") != data:
            raise SystemExit("Stale Unicode tables. Run python3 blood/generate_unicode.py")
        check_properties(rows)
        check_mappings(rows)
        check_folds(rows)
    else:
        target.write_text(data, encoding="ascii")
