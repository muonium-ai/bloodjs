const proto = {inherited: 3, own: 7};
const data = {__proto__: proto, own: 2, 10: 10, 2: 2, get last(){return this.own + 1}};
print(Object.keys(data).join(","), Object.values(data).join(","));
for (const pair of Object.entries(data)) print(pair.join("="));
const keys = [];
for (let k in data) keys.push(() => k);
print(keys.map(f => f()).join(","));
let out = "";
outer: for (const x of [1, 2, 3]) {
    for (const y of ["a", "b"]) {
        try {
            if (x === 2) continue outer;
            if (x === 3) break outer;
            out += y;
        } finally { out += x; }
    }
}
print(out);
for (const c of "a🙂b") print(c);
out
