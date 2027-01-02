const D = Intl.DurationFormat;
const samples = [
    {hours:1,minutes:30}, {seconds:0}, {hours:-12345,minutes:-2,seconds:-1},
    {years:2,months:1,weeks:3,days:4,hours:5,minutes:6,seconds:7,milliseconds:8,microseconds:9,nanoseconds:10},
    {days:1,seconds:2,milliseconds:314}, {milliseconds:-9}, {seconds:1,nanoseconds:1}
];
for (const locale of ["en","en-US","en-GB","de","fr","es","ja","zh","zh-Hant","ar","ru","pt","pt-BR","it","ko","nl"]) {
    for (const style of ["long","short","narrow","digital"]) {
        const f = new D(locale,{style});
        print(JSON.stringify(f.resolvedOptions()));
        for (const d of samples) print(f.format(d), JSON.stringify(f.formatToParts(d)));
    }
}
for (const o of [{hours:"numeric"}, {minutes:"2-digit"}, {seconds:"numeric",fractionalDigits:0},
                 {milliseconds:"numeric",style:"long",fractionalDigits:3}, {microseconds:"numeric"},
                 {nanoseconds:"numeric"}, {style:"digital",hoursDisplay:"auto",minutesDisplay:"auto",secondsDisplay:"auto"},
                 {style:"digital",fractionalDigits:2,numberingSystem:"arab"}, {days:"long",secondsDisplay:"always"}]) {
    const f = new D("en",o);
    print(JSON.stringify(f.resolvedOptions()));
    for (const d of samples) print(f.format(d),JSON.stringify(f.formatToParts(d)));
}
const f = new D("en");
for (const input of ["PT1H30M","-P2DT1.5H","PT1,25M","P1Y2M3W4DT5H6M7.00800901S","PT0S",
                     "P","PT","PT1.5H2S","P1.5D","PT2M1H","PT0.1234567890S",{},null,1,
                     {days:1,hours:-1},{hours:1.25},{minutes:Infinity},{days:1n},{years:4294967296},
                     {seconds:9007199254740992},{minutes:"3"}]) {
    try { print(f.format(input)); } catch(e) { print(e.name); }
}
print(D.supportedLocalesOf(["en","zz","de","en"]),f.format.length,f.formatToParts.length);
for (const fn of [()=>D(),()=>f.format.call({},{}),()=>new D("en",{hours:"numeric",minutes:"long"}),
                  ()=>new D("en",{milliseconds:"numeric",millisecondsDisplay:"always"}),
                  ()=>new D("en",{fractionalDigits:10}),()=>new D("en",{numberingSystem:"a-b"})]) {
    try { print(fn()); } catch(e) { print(e.name); }
}
for (const locale of ["fr-CA","pl","en-u-nu-arab","zz"]) {
    const local = new D(locale,{milliseconds:"numeric"});
    const d = {minutes:1500,seconds:12345,milliseconds:250};
    print(local.format(d),JSON.stringify(local.formatToParts(d)));
}
