"""Extract formatting patterns, locale metadata and display names from QuickJS."""
import codecs
import json
import re
from pathlib import Path
import subprocess
import sys

from generate_unicode import pack

HERE = Path(__file__).resolve().parent
LOCALES = "en en-US en-GB de fr es ja zh zh-Hant ar ru pt pt-BR it ko nl".split()
EXTRACT = r"""
function data(locale) {
    const out = {};
    const date = (month, day, hour = 6, year = 2021) => Date.UTC(year, month, day, hour, 4, 5);
    const fmt = options => new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options });
    const sample = date(0, 3);
    for (const width of ["long", "short", "narrow"]) {
        const month = fmt({month: width}), weekday = fmt({weekday: width}), era = fmt({era: width, year: "numeric"});
        out["month." + width] = Array.from({length: 12}, (_, i) => month.format(date(i, 1)));
        out["weekday." + width] = Array.from({length: 7}, (_, i) => weekday.format(date(0, i+3)));
        out["era." + width] = [-1, 2021].map(y => era.formatToParts(date(0, 3, 6, y)).find(p => p.type === "era").value);
    }
    const opts = fmt({hour:"numeric", minute:"numeric"}).resolvedOptions();
    const clock = fmt({hour:"numeric", hour12:true});
    out.defaults = [opts.hourCycle, opts.numberingSystem, ...[6,18].map(h =>
        clock.formatToParts(date(0,3,h)).find(p => p.type === "dayPeriod").value)];
    // Record field widths and literal separators, never the formatted date.
    for (const dateStyle of ["short","medium","long","full"]) {
        out[dateStyle] = fmt({dateStyle}).formatToParts(sample).map(({type,value}) => {
            if (type === "literal") return ":" + value;
            const widths = ["numeric","2-digit","long","short","narrow"];
            for (const width of widths) {
                if (type === "weekday" && widths.indexOf(width) < 2) continue;
                if (fmt({[type]:width}).format(sample) === value) return type+"."+width;
            }
            throw Error(locale+" "+type+" "+value);
        });
    }
    for (const style of ["long","short","narrow"]) {
        // Unit suffixes include the locale-specific spacing before the label.
        const duration = new Intl.DurationFormat(locale, {style});
        const units = ["years","months","weeks","days","hours","minutes","seconds",
                       "milliseconds","microseconds","nanoseconds"];
        out["duration."+style] = units.flatMap(unit => [1,2].map(n => {
            const parts = duration.formatToParts({[unit]:n});
            if (parts[0].type !== "integer" || parts[parts.length-1].type !== "unit")
                throw Error(locale+" "+unit);
            return parts.slice(1).map(p=>p.value).join("");
        }));
        for (const type of ["conjunction","disjunction","unit"]) {
            const f = new Intl.ListFormat(locale,{style,type});
            const separators = a => f.formatToParts(a).filter(p=>p.type==="literal").map(p=>p.value);
            out[type+"."+style] = [...separators(["A","B"]),...separators(["A","B","C","D"])];
        }
    }
    const nf = options => new Intl.NumberFormat(locale, options);
    const decimal = nf({}), parts = decimal.formatToParts(12345.6);
    const symbol = type => parts.find(p => p.type === type).value;
    out.number = [symbol("group"), symbol("decimal"), decimal.format(NaN), decimal.format(Infinity)];
    // Keep sign placement, directional marks and spacing as typed parts.
    for (const style of ["decimal", "percent", "currency", "accounting"]) {
        const options = style === "accounting" ? {style:"currency", currencySign:style} : {style};
        for (const sign of ["positive", "negative", "plus"]) {
            const f = nf({...options, currency:"EUR", signDisplay:sign === "plus" ? "always" : "auto"});
            out[style+"."+sign] = f.formatToParts(sign === "negative" ? -1 : 1)
                .filter(p => !["decimal","fraction"].includes(p.type))
                .map(p => ["integer","currency"].includes(p.type) ? p.type : p.type+":"+p.value);
        }
    }
    for (const currency of currencies) {
        const labels = ["symbol","narrowSymbol"].map(currencyDisplay =>
            nf({style:"currency",currency,currencyDisplay}).formatToParts(1).find(p => p.type === "currency").value);
        if (labels.some(label => label !== currency)) out["currency."+currency] = labels;
    }
    return out;
}
"""


RELATIVE = r"""
function relative(locale) {
    const rows = {};
    for (const style of ["long","short","narrow"]) {
        const fmt = new Intl.RelativeTimeFormat(locale, {style});
        const auto = new Intl.RelativeTimeFormat(locale, {style,numeric:"auto"});
        for (const unit of ["second","minute","hour","day","week","month","quarter","year"]) {
            const row = [-1,0,1].map(n => {
                const parts = auto.formatToParts(n, unit);
                return parts.length === 1 && parts[0].type === "literal" ? parts[0].value : "";
            });
            // Store past and future patterns for one, other, then Polish few and many.
            for (const n of locale === "pl" ? [1,1.5,2,5] : [1,2]) {
                for (const value of [-n,n]) {
                    const parts = fmt.formatToParts(value, unit);
                    const prefix = parts[0].type === "literal" ? parts[0].value : "";
                    const suffix = parts[parts.length-1];
                    if (suffix.type !== "literal" || /[#|]/.test(prefix + suffix.value))
                        throw Error(locale + " " + unit);
                    row.push(prefix + "#" + suffix.value);
                }
            }
            rows[style+"."+unit] = row.join("|");
        }
    }
    return rows;
}
const locales = ["en","de","fr","es","ja","zh","pl","ru","pt","ko","it"];
print(JSON.stringify(locales.map(locale => [locale, relative(locale)])));
print(JSON.stringify([...locales, "nl", "ar", "fr-CA"].map(locale => {
    const parts = new Intl.RelativeTimeFormat(locale).formatToParts(12345.6,"second");
    const symbol = type => parts.find(p => p.type === type).value;
    return [locale, symbol("group") + "|" + symbol("decimal")];
})));
print(JSON.stringify(Intl.supportedValuesOf("numberingSystem").map(numberingSystem => {
    const fmt = new Intl.RelativeTimeFormat("en", {numberingSystem});
    return [numberingSystem, Array.from({length:10}, (_,n) => fmt.format(n,"day").split(" ")[1]).join("|")];
})));
"""


def relative_data():
    output = subprocess.check_output([HERE.parent / "qjs", "--experimental", "-e", RELATIVE])
    locales, separators, systems = map(json.loads, output.splitlines())
    lines = ["fn relative_patterns(language: str, key: str) -> str {", "    match language {"]
    for locale, rows in locales:
        lines.append(f'        "{locale}" => match key {{')
        grouped = {}
        for key, row in rows.items():
            grouped.setdefault(row, []).append(json.dumps(key))
        for row, keys in grouped.items():
            lines.append(f'            {" | ".join(keys)} => {json.dumps(row, ensure_ascii=False)}')
        lines.extend(['            _ => ""', '        }'])
    lines.extend(['        _ => ""', '    }', '}', '',
                  'fn relative_digits(system: str) -> str {', '    match system {'])
    for system, digits in systems:
        lines.append(f'        "{system}" => "{digits}"')
    lines.extend(['        _ => ""', '    }', '}', ''])
    lines.extend(['fn relative_separators(locale: str) -> str {', '    match locale {'])
    for locale, symbols in separators:
        lines.append(f'        "{locale}" => "{symbols}"')
    lines.extend(['        _ => ""', '    }', '}', ''])
    return lines


def check_intl(keys, body, setup=""):
    for start in range(0, len(keys), 200):
        batch = keys[start:start + 200]
        script = setup + 'for (const key of ' + json.dumps(batch) + ') {' + body + '}'
        expected, actual = [
            subprocess.check_output([*command, "-e", script], timeout=15).splitlines()
            for command in ([HERE.parent / "qjs", "--experimental"], [HERE / "bloodjs"])
        ]
        if len(expected) != len(batch) or len(actual) != len(batch):
            raise SystemExit(f"Unexpected output length at {batch[0]}")
        for key, a, b in zip(batch, expected, actual):
            if a != b:
                raise SystemExit(f"{key}: QuickJS {a!r}, BloodJS {b!r}")


def locale_data(source):
    def array(name):
        return source.split(name + "[] = {", 1)[1].split("};", 1)[0]

    scripts = re.findall(r'"([^"]*)"', array("intl_script_codes"))
    regions = re.findall(r'"([^"]*)"', array("intl_region_codes"))
    table = source.split("likely_subtags_tab[] =", 1)[1].split(";", 1)[0]
    entries = {}
    for encoded in re.findall(r'"([^"]+)"', table):
        key, lang, codes = codecs.decode(encoded, "unicode_escape").split("\0", 2)
        script, region = codes
        entries[key] = "-".join([(lang or key).split("-")[0], scripts[ord(script)], regions[ord(region)]])
    count = int(re.search(r"likely_subtags_count = (\d+)", source)[1])
    if len(entries) != count:
        raise ValueError("Incomplete likely subtag table")
    if "--check-locales" in sys.argv:
        check_intl(sorted(entries), """
            const l = new Intl.Locale(key);
            print(key, String(l), String(l.maximize()), String(l.minimize()), l.getTextInfo().direction);
        """)
        print(f"{len(entries)} likely subtag keys matched QuickJS")
    # Fixed-width ASCII records allow binary search without a runtime map.
    width = max(map(len, entries))
    size = width + max(map(len, entries.values()))
    records = "".join((key.ljust(width) + entries[key]).ljust(size) for key in sorted(entries))
    lines = [f"const LIKELY_KEY: u64 = {width}", f"const LIKELY_SIZE: u64 = {size}",
             f'const LIKELY_DATA: str = "{records}"', "",
             "fn locale_direction(script: str) -> str {", "    match script {"]
    for bit, direction in enumerate(["ltr", "rtl"]):
        names = re.findall(r'("[A-Za-z]+"), ' + str(bit), array("script_dir_tab"))
        lines.append(f'        {" | ".join(names)} => "{direction}"')
    lines.extend(['        _ => ""', '    }', '}', ''])
    return lines


def display_data(source):
    # The reference stores pairs of NUL-delimited codes and UTF-8 labels.
    # Keep fixed-width search keys separate from variable-width values.
    kinds = {"languages": "language", "regions": "region", "regions_short": "shortRegion",
             "calendars": "calendar", "scripts": "script", "currencies": "currency",
             "dateTimeFields": "dateTimeField"}
    lines = ["fn display_lookup(table: str, code: str) -> str {", "    match table {"]
    tables = re.findall(r'static const char dn_([a-z]+)_(\w+)\[\] = "(.*)";', source)
    if len(tables) != 2 * len(kinds):
        raise ValueError("Unexpected DisplayNames tables")
    checked = 0
    for locale, name, raw in tables:
        fields = raw.split(r"\000")
        if fields.pop() or len(fields) % 2 or any("\\" in s for s in fields):
            raise ValueError(name)
        entries = dict(zip(fields[::2], fields[1::2]))
        if "--check-locales" in sys.argv:
            options = {"type": kinds[name], "fallback": "none"}
            if name == "regions_short":
                options.update(type="region", style="short")
            codes = sorted(entries)
            if name == "calendars":
                codes.extend(["gregory", "ethioaa"])
            check_intl(codes, "try { print(key, f.of(key)); } catch (e) { print(key, e.name); }",
                       f'const f = new Intl.DisplayNames("{locale}", {json.dumps(options)});')
            checked += len(codes)
        width = max(map(len, entries))
        index, labels = [], bytearray()
        for key, label in sorted(entries.items()):
            data = label.encode()
            index.append(key.ljust(width) + pack(len(labels), 3) + pack(len(data), 2))
            labels.extend(data)
        values = json.dumps(labels.decode().replace("$", "$$"), ensure_ascii=False)
        lines.append(f'        "{locale}.{kinds[name]}" => display_entry(code,{width},"{"".join(index)}",{values})')
    lines.extend(['        _ => ""', '    }', '}', ''])
    if checked:
        print(f"{checked} display name lookups matched QuickJS")
    keys = ["calendar", "collation", "currency", "numberingSystem", "timeZone", "unit"]
    script = f'print(JSON.stringify({json.dumps(keys)}.map(k => Intl.supportedValuesOf(k))))'
    arrays = json.loads(subprocess.check_output([HERE.parent / "qjs", "--experimental", "-e", script]))
    lines.extend(["fn intl_supported_values(key: str) -> str {", "    match key {"])
    for key, values in zip(keys, arrays):
        lines.append(f'        "{key}" => {json.dumps("|".join(values))}')
    lines.extend(['        _ => ""', '    }', '}', ''])
    return lines


def generate():
    source = (HERE.parent / "intl/locale-data.c").read_text()
    codes = re.findall(r'"([A-Z]{3})"', source.split("currency_code_tab[] = {")[1].split("};")[0])
    # Some currency digit overrides have no localized symbol in the CLDR table.
    impl = (HERE.parent / "intl/intl.c").read_text()
    overrides = impl.split("int js_intl_get_currency_digits(")[1].split("}")[0]
    codes = sorted(set(codes) | set(re.findall(r'"([A-Z]{3})"', overrides)))
    script = f"const currencies = {json.dumps(codes)};" + EXTRACT
    script += f"print(JSON.stringify({json.dumps(LOCALES)}.map(data)));"
    script += """print(JSON.stringify(currencies.map(currency =>
        Intl.NumberFormat("en",{style:"currency",currency}).resolvedOptions().minimumFractionDigits)))"""
    output = subprocess.check_output([HERE.parent / "qjs", "--experimental", "-e", script])
    tables, digits = map(json.loads, output.splitlines())
    lines = ["namespace bloodjs", "", "// Generated by generate_intl.py from the local QuickJS CLDR tables.",
             'fn intl_data(locale: str, key: str) -> str {', '    match locale {']
    for locale, table in zip(LOCALES, tables):
        lines.append(f'        "{locale}" => match key {{')
        for key, row in table.items():
            if any("|" in item for item in row):
                raise ValueError(row)
            lines.append(f'            "{key}" => {json.dumps("|".join(row).replace("$", "$$"), ensure_ascii=False)}')
        lines.extend(['            _ => ""', '        }'])
    lines.extend(['        _ => ""', '    }', '}', ''])
    lines.extend(["fn intl_currency_digits(code: str) -> u64 {", "    match code {"])
    for width in sorted(set(digits) - {2}):
        names = " | ".join(json.dumps(c) for c, n in zip(codes, digits) if n == width)
        lines.append(f"        {names} => {width}")
    lines.extend(["        _ => 2", "    }", "}", ""])
    lines.extend(relative_data())
    lines.extend(locale_data(source))
    lines.extend(display_data(source))
    return "\n".join(lines)


if __name__ == "__main__":
    output = HERE / "intl_data.blood"
    source = generate()
    if "--check" in sys.argv or "--check-locales" in sys.argv:
        if output.read_text() != source:
            raise SystemExit("Regenerate intl_data.blood with generate_intl.py")
    else:
        output.write_text(source)
