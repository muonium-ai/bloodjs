const bits = [1 << 31, -3 >> 1, -3 >>> 1, "0xff" & 5, ~NaN, 1 | 2 ^ 3 & 4];
print(bits.join(), 2 + 3 << 1, 5 & 2 === 2, 3 << -1);
let n = 5;
n <<= 2;
n |= 3;
n ^= 2;
n &= 15;
n **= 2;
print(n, n >>= 1, n >>>= 2);
const obj = { x: 7, f(a) { return this.x + a; } };
let hits = 0;
print(obj?.f?.(1), obj["f"]?.(2), obj.none?.(hits++), null?.[hits++].ignored, hits);
print(delete obj?.x, delete null?.x, obj?.x ?? "gone");
print(false ?? 1, 0 ?? 2, "" ?? 3, (null ?? false) || 4, true?.5:0);
let log = "";
const holder = {
    get n() { log += "g"; return this.value; },
    set n(v) { log += "s"; this.value = v; }
};
function get() { log += "r"; return holder; }
function key() { log += "k"; return "n"; }
function rhs() { log += "v"; return 8; }
print(get()[key()] ??= rhs(), get()[key()] ||= rhs(), get()[key()] &&= 3);
print(log, holder.value);
const custom = { valueOf() { return 6; }, toString() { return "six"; } };
print(custom + 2, custom << 1, custom == 6, custom === 6, String(custom), Number(custom));
print([1,2] + "!", [2] * [4], [] == 0);
class Base {
    get a() { return this.v; }
    set a(v) { this.v = v; }
    plus(x) { return this.v + x; }
}
class Child extends Base {
    run() { super.a ??= 4; super.a <<= 1; return super.plus?.(2); }
}
new Child().run()
