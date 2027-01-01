const proto = {
    get doubled() { return this.value * 2; },
    set doubled(v) { this.value = v / 2; }
};
const o = Object.create(proto, {
    value: {value: 4, writable: true, enumerable: true},
    hidden: {value: 9}
});
print(Object.keys(o).join(), Reflect.ownKeys(o).join());
print(JSON.stringify(Object.getOwnPropertyDescriptors(o)));
print(Reflect.set(proto, "doubled", 14, o), Reflect.get(proto, "doubled", o));
print(Reflect.has(o, "doubled"), Reflect.deleteProperty(o, "hidden"));
print(Reflect.defineProperty(o, "value", {writable: false}), Reflect.set(o, "value", 100));
Object.preventExtensions(o);
print(Object.isFrozen(o), Object.isSealed(o), Reflect.isExtensible(o));
const a = [1, 2, 3];
Object.defineProperty(a, "1", {configurable: false});
print(Reflect.set(a, "length", 0), a.length, a.join());
print(Reflect.apply(Math.max, null, [2, 5, 3]));
function Item(n) { this.n = n; }
print(Reflect.construct(Item, [42]).n);
