const locales = "en en-US en-GB de fr es ja zh zh-Hant ar ru pt pt-BR it ko nl".split(" ");
const options = [
    {}, {style: "percent"},
    {style: "currency", currency: "USD"},
    {style: "currency", currency: "jpy"},
    {style: "currency", currency: "EUR", currencySign: "accounting"},
    {style: "currency", currency: "KWD", currencyDisplay: "code"},
    {notation: "engineering"}, {notation: "scientific"},
    {minimumIntegerDigits: 4, maximumFractionDigits: 2, signDisplay: "exceptZero"},
    {useGrouping: false, minimumFractionDigits: 3, signDisplay: "always"},
    {minimumSignificantDigits: 3, maximumSignificantDigits: 4},
    {useGrouping: "min2", minimumFractionDigits: 2, trailingZeroDisplay: "stripIfInteger"},
];
const values = [0, -0, -1.239, 0.00005, 1.005, -12345.675, 999.9999, 1e23, NaN, -Infinity];
for (const locale of locales) {
    for (const settings of options) {
        const f = Intl.NumberFormat(locale, settings);
        print(locale, JSON.stringify(settings), ...values.map(f.format));
        print(JSON.stringify(f.formatToParts(-12345.675)));
    }
}
for (const settings of options) {
    const f = new Intl.NumberFormat("en", settings);
    print(f instanceof Intl.NumberFormat, f.format === f.format, JSON.stringify(f.resolvedOptions()));
    print(...[12345678901234567890n, "12345678901234567890.015", "12345678901234567890e-2", "000.00", "-0"].map(f.format));
}
// The reference applies these two explicit settings independently.
print(Intl.NumberFormat("en", {minimumFractionDigits: 3, maximumFractionDigits: 1}).format(1.23456));
for (const bad of [
    () => Intl.NumberFormat("en", {style: "currency"}),
    () => Intl.NumberFormat("en", {currency: "AB"}),
    () => Intl.NumberFormat("en", {minimumSignificantDigits: 3, maximumSignificantDigits: 1}),
    () => Intl.NumberFormat("en", {minimumIntegerDigits: 0}),
    () => Intl.NumberFormat("en", {maximumSignificantDigits: 22}),
    () => Intl.NumberFormat().format(Symbol()),
    () => Intl.NumberFormat.prototype.formatToParts.call({}, 1),
]) {
    try { bad(); print("unexpected success"); } catch (e) { print(e.name); }
}
