const pair = /\b([a-z]+):(\d{1,3})\b/gi;
const text = "a:1 B:42 ignored:1234 cc:9";
let hit;
while ((hit = pair.exec(text))) {
    print(hit[0], hit[1], hit[2], hit.index, pair.lastIndex);
}
print(pair.lastIndex, pair.flags, pair instanceof RegExp, String(pair));
const token = new RegExp("\\w+", "y");
token.lastIndex = 2;
print(token.test("  ok!"), token.lastIndex, token.test("  ok!"), token.lastIndex);
print("x:3 y:12".replace(pair, (all, key, value, at) => key + "=" + (+value + at)));
print("one-two".replace(/(\w+)-(\w+)/, "$2/$1/$$"));
print("ab".replaceAll("", "-"), "a.b.c".replaceAll(".", "+"));
print(JSON.stringify("az123bz9".split(/(\d+)/, 4)));
print("a\nB".search(/^b/im), /a.b/s.test("a\nb"), /(\w+)\s+\1/i.test("Go go"));
print(/\u{1F642}/u.test("\uD83D\uDE42"), /z/u.exec("🙂z").index);
print(42 / 3 / 2, /[a/]/.test("/"));
try { new RegExp("["); } catch (e) { print(e.name); }
JSON.stringify("aabb".match(/a+|b+/g))
