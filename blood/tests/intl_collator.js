const pairs = [
    ["a", "A"], ["a", "z"], ["ä", "ae"], ["ä", "a"], ["ß", "ss"],
    ["Straße", "STRASSE"], ["é", "e\u0301"], ["σ", "ς"], ["ﬃ", "ffi"],
    ["a-b", "ab"], ["i", "ı"], ["I", "İ"], ["2", "10"], ["💡", "💪"], ["", "a"]
];
for (const locale of ["en", "de", "de-u-co-phonebk", "tr", "az", "th", "en-u-kf-upper", "en-u-kn", "de-AT"]) {
    for (const options of [{}, {sensitivity:"base"}, {sensitivity:"accent"},
                           {sensitivity:"case"}, {caseFirst:"upper"},
                           {ignorePunctuation:true}, {usage:"search"}, {numeric:true}]) {
        const c = new Intl.Collator(locale, options);
        const cmp = c.compare;
        print(locale, JSON.stringify(c.resolvedOptions()), cmp === c.compare, cmp.length,
              ...pairs.map(p => cmp(p[0], p[1])));
    }
    print(locale, ...pairs.map(p => p[0].localeCompare(p[1], locale, {sensitivity:"base"})));
}
print(["z","A","a","B","b"].sort(Intl.Collator("en").compare));
print(Intl.Collator.supportedLocalesOf(["en", "tr", "de", "az", "th", "de", "zz"]));
for (const options of [{usage:"invalid"}, {sensitivity:"invalid"}, {caseFirst:"x"},
                       {collation:"!"}, {localeMatcher:"x"}]) {
    try { Intl.Collator("en", options); } catch (e) { print(e.name); }
}
print(Intl.Collator.supportedLocalesOf(["en-u-kn-true","en-u-kn-truefoo","en-x-kn-true"]));
for (const fn of [Intl.Collator.supportedLocalesOf, Intl.Collator.prototype.resolvedOptions,
                  String.prototype.localeCompare]) print(fn.name, fn.length);
try { Intl.Collator.supportedLocalesOf("en", {localeMatcher:"invalid"}); }
catch (e) { print(e.name); }
