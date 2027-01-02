const D = Intl.DisplayNames;
const cases = [
    ["language",["en","en-US","en-us","zh-Hant-TW","de","und","zz","en-u-kn","abcd"]],
    ["region",["001","US","GB","HK","FR","DE","us","ZZ","00"]],
    ["currency",["USD","EUR","JPY","ADP","ZZZ","usd","US"]],
    ["script",["Latn","Arab","Hans","latn","Abc"]],
    ["calendar",["gregory","ethioaa","islamic-umalqura","chinese","unknown","ab"]],
    ["dateTimeField",["year","dayPeriod","weekOfYear","timeZoneName","day","invalid"]]
];
for (const locale of ["en","fr-CA","de","en-u-nu-arab"]) {
    for (const [type,codes] of cases) {
        for (const options of [{},{style:"short",fallback:"none"},{style:"narrow",languageDisplay:"standard"}]) {
            const f = new D(locale,{type,...options});
            print(JSON.stringify(f.resolvedOptions()),JSON.stringify(codes.map(code=>{
                try { return f.of(code); } catch (e) { return e.name; }
            })));
        }
    }
}
print(D.length,D.prototype.of.length,D.supportedLocalesOf(["en","xx","de","en"]));
for (const key of ["calendar","collation","currency","numberingSystem","timeZone","unit"]) {
    print(key,JSON.stringify(Intl.supportedValuesOf(key)));
}
for (const tags of [undefined,1,"EN-us",["en-us","en-US","sh","en-u-kn-true","en-u-kn"],
                    ["zh-hant-tw","sl-rozaj-biske","de-u-nu-latn-ca-gregory"],new Intl.Locale("fr")]) {
    print(JSON.stringify(Intl.getCanonicalLocales(tags)));
}
for (const fn of [()=>D("en",{type:"region"}),()=>new D("en"),()=>new D("en",{type:"country"}),
                  ()=>new D("en",{type:"region",languageDisplay:"invalid"}),()=>D.prototype.of.call({},"de"),
                  ()=>Intl.supportedValuesOf("bad"),()=>Intl.supportedValuesOf(Symbol()),
                  ()=>Intl.getCanonicalLocales(null),()=>Intl.getCanonicalLocales(["de",1]),
                  ()=>Intl.getCanonicalLocales("en-US-US")]) {
    try { print(fn()); } catch (e) { print(e.name); }
}
