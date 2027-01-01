const n = new Number("15"), s = Object("A💡"), b = new Boolean(0);
for (const v of [n, s, b]) {
    print(typeof v, v instanceof v.constructor, Object(v) === v,
          Object.prototype.toString.call(v), v.valueOf(), !!v);
}
print(n.toString(16), n.toFixed(1), Number.prototype.valueOf.call(n));
print(s.length, Object.keys(s).join(), s[1].charCodeAt(0), s.slice(1));
print(Reflect.set(s, "0", "B"), Reflect.deleteProperty(s, "length"), s[0]);
print(JSON.stringify([n, s, b]));
print(JSON.stringify({x: 1, y: 2}, [new String("y")], new Number(2)));
n.valueOf = () => 42;
s.toString = () => "changed";
b.valueOf = () => true;
print(JSON.stringify([n, s, b]));
const detached = (1).toFixed;
for (const f of [() => detached(2), () => new String(Symbol()),
                 () => Number.prototype.valueOf.call(b),
                 () => Boolean.prototype.toString.call({}),
                 () => String.prototype.valueOf.call(n)]) {
    try { f(); print("unexpected success"); } catch (e) { print(e instanceof TypeError); }
}
