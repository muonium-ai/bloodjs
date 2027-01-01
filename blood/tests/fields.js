let trace = "";
class Base {
    static created = 0;
    static { trace += "A"; }
    id = ++Base.created;
    items = [];
    empty;
    constructor() { trace += "B"; }
    get count() { return this.n; }
    set count(value) { this.n = value; }
    set blocked(value) { throw Error("unexpected setter"); }
}
class Child extends Base {
    static first = Child.next();
    static next() { return super.created + 1; }
    static { trace += this.first; }
    blocked = 8;
    n = this.id + 2;
    read = () => super.count;
    constructor() {
        trace += "C";
        super();
        trace += this.read();
    }
    update() {
        let i = 0;
        super[["count"][i++]] += 3;
        return [i, super.count++, ++super.count];
    }
}
const a = new Child();
const b = new Child();
a.items.push(1);
print(trace, a.update().join(","), a.read(), b.read());
print(a.items.length, b.items.length, Object.hasOwn(b, "empty"));
JSON.stringify(a)
