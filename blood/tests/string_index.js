const hi = String.fromCharCode(0xd83d), lo = String.fromCharCode(0xdca1);
for (const text of ["", "abc", "A💡B", hi, lo, hi + hi + lo, hi + lo + lo]) {
    print(text.length, JSON.stringify(text), text.isWellFormed());
    for (const i of [-Infinity, -2, -1, -0, 1.5, 2, 3, NaN, Infinity]) {
        print(JSON.stringify([text[i], text.charAt(i), text.at(i)]),
              text.charCodeAt(i), text.codePointAt(i));
    }
}
const index = {valueOf() { print("index"); return 1; }};
const receiver = {toString() { print("receiver"); return "a💡"; }};
print(String.prototype.codePointAt.call(receiver, index));
for (const bad of [1n, Symbol()]) {
    try { print("abc".at(bad)); } catch (e) { print(e instanceof TypeError); }
}
print((hi + lo) === "💡", new Map([[hi + lo, 42]]).get("💡"));
