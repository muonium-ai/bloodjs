for (const text of ["Å","Ǻ","ḛ","ß","ﬃ","①","각","𝔸","𐐀","̈́","e\u0301","\u0315\u0300","A\u0305\u0301"]) {
    print(text.normalize(), text.normalize("NFD"), text.normalize("NFKC"), text.normalize("NFKD"));
}
print("Straße ﬃ".toUpperCase(), "ΟΣ Σ ΣΣ ΣΣΑ".toLowerCase(), "İ".toLowerCase());
print("AΣ\u0301B AΣ\u0301".toLowerCase());
print("\ud800é".normalize("NFD").charCodeAt(0), "ß\udfff".toUpperCase().charCodeAt(2));
print(String.prototype.normalize.call("e\u0301"), String.prototype.slice.call(12345,1,4));
print(/(?<a\u0301>.)/.exec("x").groups["a\u0301"]);
try { "x".normalize("bad"); } catch (e) { print(e.name); }
try { const f = "abc".charCodeAt; f(0); } catch (e) { print(e.name); }
