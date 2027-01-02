const a = new Set([3, 2, 1, NaN, -0]);
const b = new Map([[1, true], [3, true], [0, false], [4, true]]);
for (const op of ["union", "intersection", "difference", "symmetricDifference"]) {
    print(op, [...a[op](b)].join(), a[op].name, a[op].length);
}
print(a.isSubsetOf(b), a.isSupersetOf(b), a.isDisjointFrom(b));
const keys = {
    size: 2,
    has() { throw new Error("unexpected has"); },
    *keys() { try { yield 4; yield 4; yield 3; } finally { print("closed"); } }
};
print(a.isSupersetOf(keys), [...a.symmetricDifference(keys)].join());
class Derived extends Set {
    static get [Symbol.species]() { throw new Error("unexpected species"); }
}
print(new Derived([1]).union(a).constructor === Set, Set[Symbol.species] === Set);
const proto = Object.getPrototypeOf(Uint8Array.prototype);
const getBytes = Object.getOwnPropertyDescriptor(proto, "byteLength").get;
print(getBytes.call(new Int32Array(3)), Reflect.construct(function(){}, [], Set) instanceof Set);
