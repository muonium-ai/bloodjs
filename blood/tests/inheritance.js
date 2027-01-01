class Base {
    constructor(n) { this.n = n; }
    get value() { return this.n; }
    set value(n) { this.n = n; }
    label() { return "base:" + this.n; }
    static label() { return this.prefix; }
}
class Middle extends Base {
    constructor(n) { super(n * 2); }
    label() { return super.label() + "!"; }
    static label() { return super.label() + "?"; }
    reader() { return () => super["value"]; }
    change(n) { super.value = n; }
}
class Child extends Middle {}
Child.prefix = "child";
const c = new Child(6);
const read = c.reader();
print(c.label(), Child.label(), read());
c.change(17);
print(read(), c instanceof Base, c instanceof Middle, c instanceof Child);
print(Object.getPrototypeOf(Child) === Middle, Object.getPrototypeOf(Middle.prototype) === Base.prototype);
class Broken extends Base { constructor() { this.n = 1; } }
try { new Broken(); } catch (e) { print(e instanceof ReferenceError); }
JSON.stringify(c)
class ValidationError extends Error {
    constructor(message, code) {
        super(message);
        this.name = "ValidationError";
        this.code = code;
    }
}
try { throw new ValidationError("bad", 42); }
catch (e) { print(e instanceof Error, e instanceof ValidationError, e.toString(), e.code); }
class Items extends Array { first() { return this[0]; } }
const items = new Items(4, 5);
items.push(6);
print(Array.isArray(items), items.first(), items instanceof Array, items instanceof Items);
JSON.stringify(items)
