const Locale = Intl.Locale;
function inspect(l) {
    print(String(l), String(l.maximize()), String(l.minimize()), JSON.stringify(l.getTextInfo()));
    print(JSON.stringify([l.language,l.script,l.region,l.baseName,l.variants,l.calendar,l.collation,
                          l.hourCycle,l.numberingSystem,l.caseFirst,l.numeric,l.firstDayOfWeek]));
}
for (const tag of ["en","en-GB","EN-lAtN-us","de-1996","fr-CA","ja","zh","zh-Hant","zh-Hans-TW",
                   "ar-EG","pt-BR","ko","ru","sr-Latn","az-Arab","und","und-TW","und-Arab","zz",
                   "en-Zzzz-ZZ","es-419","sl-rozaj-biske","sh","cnr","mo","de-DD","in","ji",
                   "en-u-kn-true","en-u-kn-false","de-u-nu-latn-kf-upper-co-phonebk",
                   "en-u-fw-mon-hc-h12-ca-islamicc","en-u-foo-bar-kn-yes","de-1996-u-ca-gregory-kn"]) {
    inspect(new Locale(tag));
}
for (const options of [{language:"FR",script:"latn",region:"ca"}, {numeric:false,caseFirst:"lower"},
                       {hourCycle:"h23",calendar:"buddhist",numberingSystem:"thai",firstDayOfWeek:7},
                       {variants:"rozaj-biske"}, {collation:"phonebk",numeric:true}]) {
    inspect(new Locale(new Locale("en-US-u-kn-nu-latn"),options));
}
for (const tag of [undefined,null,1,"","abcde!","abcd","en_uk","en-us-gb","en-u","de-1996-1996"]) {
    try { print(String(new Locale(tag))); } catch (e) { print(e.name); }
}
for (const options of [{region:"USA"},{language:"a"},{variants:"foo"},{script:"LAT"},
                       {hourCycle:"h25"},{caseFirst:"x"},{firstDayOfWeek:8},{calendar:"invalid!"}]) {
    try { print(String(new Locale("en",options))); } catch (e) { print(e.name); }
}
const l = new Locale("fr-CA");
print(Locale.length,l.maximize.length,l instanceof Locale,Object.prototype.toString.call(l));
print(new Intl.Collator(l).resolvedOptions().locale,Intl.Collator.supportedLocalesOf([l,"fr-CA"]));
for (const fn of [()=>Locale("en"),()=>l.maximize.call({}),()=>l.toString.call(new Intl.Collator())]) {
    try { print(fn()); } catch (e) { print(e.name); }
}
