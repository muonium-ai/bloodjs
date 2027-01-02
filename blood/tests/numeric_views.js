print(1_000.5_0e-0_1, .0_5, 0xf_f, 0b1_01, 0o7_0, 9_007_199_254_740_993n);
print(({0x1_0: 1, 1_0n: 2, "1_0": 3})[16], Number("1_0"), parseInt("1_0"));
const input = [-1n, 1n << 63n, (1n << 64n) + 3n, 9007199254740993n, 9007199254740992n];
const signed = new BigInt64Array(input);
print(signed.join(), signed.sort().join(), new BigUint64Array(signed).join());
const view = new DataView(signed.buffer);
view.setBigUint64(1, 0xfedc_ba98_7654_3210n);
print(view.getBigInt64(1), view.getBigUint64(1, true).toString(16));
const unsigned = BigUint64Array.from([true, "33", -2n]);
unsigned[0] = { valueOf() { return -1n; } };
print(unsigned.join(), unsigned.map(x => x + 1n).join(), unsigned.filter(x => x > 34n).join());
print(Object.prototype.toString.call(unsigned), Object.keys(unsigned).join(), [...unsigned].join());
const log = [];
BigInt64Array.from([1, 2], n => {
    log.push("map" + n);
    return { valueOf() { log.push("value" + n); return BigInt(n); } };
});
print(log.join());
for (const f of [() => unsigned[0] = 1, () => signed.set(new Uint8Array(0)),
                 () => new Uint16Array([0n]), () => new BigInt64Array(2n),
                 () => signed.fill(1), () => new BigUint64Array(new Int8Array())]) {
    try { f(); print("accepted"); } catch (e) { print(e.name); }
}
for (const code of ["1__0", "0x_1", "if (true) let a", "let a; {var a}",
                    "(x,x)=>x", "({__proto__: {}, __proto__: {}})",
                    "function f(x=1){'use strict';}"]) {
    try { eval(code); print("accepted"); } catch (e) { print(e.name); }
}
const target = function() {}.bind(null);
Object.defineProperty(target, "prototype", { get() { throw new Error("early prototype read"); } });
try { Reflect.construct(BigInt64Array, [Symbol()], target); } catch (e) { print(e.name); }
try { var X = (class X extends X {}); } catch (e) { print(e.name); }
