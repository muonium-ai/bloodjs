// Compare the full calendar year and each list style against the local CLDR data.
const locales = "en en-US en-GB de fr es ja zh zh-Hant ar ru pt pt-BR it ko nl".split(" ");
for (const locale of locales) {
    for (const dateStyle of ["short", "medium", "long", "full"]) {
        const f = new Intl.DateTimeFormat(locale, {dateStyle, timeZone: "UTC"});
        const format = f.format;
        for (let month = 0; month < 12; month++) {
            print(locale, dateStyle, month, format(Date.UTC(2024, month, month + 1)));
        }
    }
    for (const type of ["conjunction", "disjunction", "unit"]) {
        for (const style of ["short", "long", "narrow"]) {
            const f = new Intl.ListFormat(locale, {type, style});
            for (let i = 0; i <= 5; i++) {
                print(locale, type, style, i, f.format(["A", "B", "C", "D", "E"].slice(0, i)));
            }
        }
    }
}
print(Object.prototype.toString.call(Intl), Object.keys(Intl).length);
for (const timeZone of ["UTC", "+05:30", "-03:30"]) {
    const clock = new Intl.DateTimeFormat("en", {timeZone, hour: "numeric", minute: "numeric"});
    print(clock.format(0), clock.format(Date.UTC(2024, 1, 29, 21, 45)));
}
const date = Intl.DateTimeFormat("de", {dateStyle: "full", timeZone: "UTC"});
print(JSON.stringify(date.formatToParts(0)), JSON.stringify(date.resolvedOptions()));
print(date instanceof Intl.DateTimeFormat, date.format === date.format);
const list = new Intl.ListFormat("es");
print(JSON.stringify(list.formatToParts(new Set(["a", "b", "c"]))), JSON.stringify(list.resolvedOptions()));
print(Intl.ListFormat.supportedLocalesOf(["en-GB", "de", "de"]).join());
for (const bad of [
    () => date.format(NaN),
    () => new Intl.DateTimeFormat("en", {dateStyle: "short", year: "numeric"}),
    () => list.format(["a", 1]),
    () => new Intl.ListFormat("en", {type: "invalid"}),
    () => Intl.ListFormat.prototype.format.call({}, [])
]) {
    try { bad(); print("unexpected success"); } catch (e) { print(e.name); }
}
