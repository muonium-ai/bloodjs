const sample = "aAΩςΣßKſ🙂漢ーé٣#";
for (const property of ["Lower", "Upper", "L", "Cased_Letter", "gc=Nd",
                        "Script=Greek", "scx=Hira", "Emoji", "ASCII", "Assigned"]) {
    for (const flags of ["gu", "giu", "gv", "giv"]) {
        for (const escape of ["\\p", "\\P"]) {
            const re = new RegExp(escape + "{" + property + "}", flags);
            print(re.flags, sample.replace(re, "_"));
        }
    }
}
print("abcAB".replace(/[\q{a|ab|abc}--\q{ABC}]/giv, "_"));
print("abcAB".replace(/[\q{a|ab|abc}&&\q{AB}]/giv, "_"));
print("A1β2".replace(/[[\p{L}--\p{ASCII}]\p{N}]/gv, "_"));
print(/([\q{a|abc}])bc/v.exec("abc")[1]);
print(RegExp.lastMatch, RegExp.$1, RegExp.input);
