const P = Intl.PluralRules;
const values = [0, -0, 0.01, 0.5, 0.9995, 1, -1, 1.0005, 1.25, 1.5, 2, 3, 4, 5, 10, 11, 12, 14,
                20, 21, 22, 104, 111, 1000000, 2123456, 123456789012345678901n, "9007199254740993",
                "1.00000000000000000001", NaN, Infinity, -Infinity];
for (const locale of ["en","en-GB","fr","fr-CA","ja","ko","zh-Hant","ru","ru-RU","ar","gv","sl","zz","de-u-nu-arab"]) {
    for (const type of ["cardinal","ordinal"]) {
        const p = new P(locale,{type});
        print(JSON.stringify(p.resolvedOptions()),values.map(n=>p.select(n)).join());
        print(p.selectRange(1,1),p.selectRange(2,1),p.selectRange(-Infinity,Infinity));
    }
}
const samples = [-12.5,-2.5,-1.5,-1.1,-0.51,-0.5,-0.49,0,0.1,0.5,0.95,1,1.01,1.5,1.999,2.5,3.5,9.99,21.25,99.99];
for (const locale of ["en","ru","fr"]) {
    for (const roundingMode of ["ceil","floor","expand","trunc","halfCeil","halfFloor","halfExpand","halfTrunc","halfEven"]) {
        for (const roundingIncrement of [1,2,5,25]) {
            const p = new P(locale,{maximumFractionDigits:0,roundingMode,roundingIncrement});
            print(locale,roundingMode,roundingIncrement,samples.map(n=>p.select(n)).join());
        }
    }
    for (const options of [{notation:"compact",compactDisplay:"long"},{maximumSignificantDigits:2},
                           {minimumSignificantDigits:1,maximumSignificantDigits:1},
                           {minimumFractionDigits:3, maximumFractionDigits:1,roundingIncrement:5},
                           {roundingPriority:"morePrecision",maximumFractionDigits:0},
                           {roundingPriority:"lessPrecision",maximumFractionDigits:0},
                           {notation:"scientific",trailingZeroDisplay:"stripIfInteger"}]) {
        const p = new P(locale, options);
        print(JSON.stringify(p.resolvedOptions()),values.map(n=>p.select(n)).join());
    }
}
const p = new P();
print(p.select.length,p.selectRange.length,P.supportedLocalesOf(["ru","en","zz","ru"]));
for (const fn of [()=>P(),()=>p.select(),()=>p.select(Symbol()),()=>p.selectRange(1),
                  ()=>p.selectRange(NaN,0),()=>p.selectRange("oops",1),()=>p.select.call({},1),
                  ()=>new P("en",{type:"other"}),()=>new P("en",{roundingMode:"none"}),
                  ()=>new P("en",{maximumFractionDigits:101}),()=>new P("en",{roundingIncrement:0})]) {
    try { print(fn()); } catch (e) { print(e.name); }
}
