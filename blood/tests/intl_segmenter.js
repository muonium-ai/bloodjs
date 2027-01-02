const S = Intl.Segmenter;
for (const locale of [undefined,"en-GB","fr-CA","de-u-nu-latn","ja","ko","hi","zh-Hant","zz",["zz","sr-Latn"]]) {
    print(JSON.stringify(new S(locale).resolvedOptions()));
}
print(S.supportedLocalesOf(["fr","zz","en","fr"]));
for (const granularity of ["grapheme","word","sentence"]) {
    const f = new S("en",{granularity});
    print(JSON.stringify(f.resolvedOptions()));
    for (const input of ["", "𠮷野家", "e\u0301x", "👩🏽‍💻!❤️", "🇬🇧🇫🇷",
                         "각나각", "กิ้ข", "a\r\nb", "a\ud800b\udc00",
                         "A!  Next? End.", "don't +3.14% $4-5 _", "你好，世界"]) {
        const segments = f.segment(input);
        print(JSON.stringify(Array.from(segments)));
        const found = [];
        for (let i = -1; i <= input.length; i++) found.push(segments.containing(i));
        print(JSON.stringify(found));
    }
}
const f = new S();
const segments = f.segment("A💡");
const a = segments[Symbol.iterator](), b = segments[Symbol.iterator]();
print(JSON.stringify([a.next(),a.next(),b.next(),a.next(),a.next(),b.next()]));
print(JSON.stringify([segments.containing(),segments.containing(2.9),segments.containing(Infinity)]));
print(f.segment.length,segments.containing.length,a.next.length,typeof a[Symbol.iterator]);
for (const fn of [()=>S(),()=>new S("en",{granularity:"line"}),()=>new S("en",{localeMatcher:"bad"}),
                  ()=>f.segment(Symbol()),()=>f.segment.call({},1),()=>a.next.call(segments),
                  ()=>segments.containing.call(a,1),()=>segments.containing(1n)]) {
    try { print(fn()); } catch (e) { print(e.name); }
}
