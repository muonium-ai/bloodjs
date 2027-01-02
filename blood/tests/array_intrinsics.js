for (const fn of [Math.pow, Object.defineProperty, Array.prototype.slice, Date.prototype.getMonth,
                  Promise.prototype.then, Reflect.construct, Symbol.prototype[Symbol.toPrimitive]]) {
    const d = Object.getOwnPropertyDescriptor(fn, "length");
    print(fn.name, fn.length, d.writable, d.enumerable, d.configurable, fn instanceof Function);
}
const a = Array.prototype;
const values = {0: "c", 2: "a", get length() { return 3.8; }};
print(a.map.call(values, (s, i) => s + i).join("|"), a.includes.call(values, undefined));
print(a.reduceRight.call(values, (s, x) => s + x), a.toSorted.call(values).join("|"));
print(a.filter.call("abc", c => c !== "b").join(""), a.at.call("abc", -1));
const p = new Proxy({length: 2}, {
    has() { throw new Error("unexpected has"); },
    get(t, k) { return k === "length" ? 2 : k; }
});
print(a.includes.call(p, "1"), a.find.call(p, x => x === "0"));
const obj = {0: "one", 2: "three", length: 3, [Symbol.isConcatSpreadable]: true};
const result = [0].concat(obj);
print(result.join("|"), 2 in result);
function Output(n) { this.requested = n; }
const input = [1, , 3];
input.constructor = {[Symbol.species]: Output};
for (const out of [input.map(x => x + 1), input.filter(Boolean), input.slice(), input.concat([4])]) {
    print(out instanceof Output, out.requested, out.length, out[0], 1 in out);
}
const cls = class { static initial = this.name; };
const [Other = class {}] = [];
print(cls.name, cls.initial, Other.name);
const folded = input.flatMap(x => [x,,x]);
print(folded instanceof Output, folded.requested, folded[3], folded.length);
const numbers = new Uint8Array([2, 11]);
a.sort.call(numbers);
print(numbers.join(), numbers.sort().join());
print(Object.keys(a[Symbol.unscopables]).join());
class Custom {
    static name() { return "custom"; }
    static length() { return 42; }
}
print(Custom.name(), Custom.length());
