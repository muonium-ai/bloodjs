const units = ["second","minute","hour","day","week","month","quarter","year"];
for (const locale of ["en","de","fr","es","ja","zh","pl","ru","pt","ko","it","nl","ar","fr-CA"]) {
    for (const style of ["long","short","narrow"]) {
        for (const numeric of ["always","auto"]) {
            const f = new Intl.RelativeTimeFormat(locale, {style, numeric});
            print(JSON.stringify(f.resolvedOptions()));
            for (const unit of units) {
                print(unit, ...[-5,-1,-0,0,1,2,12,22,1.25].map(n => f.format(n, unit)));
            }
            for (const n of [-12345.6789,-1,-0,1,1234.5])
                print(JSON.stringify(f.formatToParts(n,"days")));
        }
    }
}
for (const locale of ["en-u-nu-arab","de-u-nu-deva","en-u-nu-foobar","en-u-nu-latn"]) {
    for (const options of [{},{numberingSystem:"latn"},{numberingSystem:"thai"}]) {
        const f = new Intl.RelativeTimeFormat(locale,options);
        print(JSON.stringify(f.resolvedOptions()), f.format(12.5,"hours"), JSON.stringify(f.formatToParts(12.5,"hours")));
    }
}
const R = Intl.RelativeTimeFormat;
const f = new R();
print(f.format.length, f.formatToParts.length, R.supportedLocalesOf(["en","zz","pl","en"]));
for (const fn of [()=>R(), ()=>new R("en",{numeric:"never"}), ()=>new R("en",{style:"wide"}),
                  ()=>new R("en",{numberingSystem:"ab"}), ()=>f.format(1,"millisecond"),
                  ()=>f.format(NaN,"day"), ()=>f.formatToParts(Infinity,"days"),
                  ()=>f.format(1n,"year"), ()=>f.format.call({},1,"day")]) {
    try { print(fn()); } catch (e) { print(e.name); }
}
