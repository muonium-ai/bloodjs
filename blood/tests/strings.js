const text = "A💡B";
print(text.length, text.charCodeAt(1), text.codePointAt(1), text.codePointAt(2));
const high = text[1], low = text[2];
print(high.isWellFormed(), low.isWellFormed(), (high+low).isWellFormed());
print(high.concat(low), text.split("").join("") === text, Array.from(text).length);
print(JSON.stringify(text.split("")), JSON.stringify(text.slice(0,2)));
print(text.indexOf(low), text.lastIndexOf(high), text.at(-1), text.includes(low, 2));
print(high.toWellFormed().charCodeAt(0), Object.keys(text).join());
print("  test ".trimStart().padStart(9,"xy"), " ab  ".trimEnd().padEnd(6,"!"));
print("ababa".lastIndexOf("aba", 1), "ababa".lastIndexOf("", 99));
print(String.fromCodePoint(0x1f4a1), String.fromCharCode(-1).charCodeAt(0));
try { String.fromCodePoint(1.5); } catch (e) { print(e.name); }
42
