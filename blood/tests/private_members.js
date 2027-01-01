class Counter {
    #value;
    constructor(value) { this.#value = value; }
    #add(n) { this.#value += n; }
    get #current() { return this.#value; }
    set #current(n) { this.#value = n; }
    update(n) { this.#add(n); return this.#current++; }
    read() { return () => this.#value; }
    static has(obj) { return #value in obj; }
    static value(obj) { return obj?.#value; }
    static #count = 0;
    static { this.#count++; }
    static count() { return this.#count; }
}
class Derived extends Counter {
    #value = "derived";
    readOwn() { return this.#value; }
}
const c = new Derived(3);
c["#value"] = 50;
const read = c.read();
Object.freeze(c);
print(c.update(2), read(), c.readOwn(), c["#value"], Counter.count());
print(Counter.has(c), Counter.has(Object.create(c)), Counter.has({...c}), Counter.value(null));
print(JSON.stringify(c), Object.getOwnPropertyNames(c).join(), Object.keys(Counter).length);
try { Counter.value({}); } catch (e) { print(e.name); }
try { Derived.count(); } catch (e) { print(e.name); }
try { Counter.has(1); } catch (e) { print(e.name); }

function make() {
    class Box {
        #x = this.#init();
        #init() { return 10; }
        static has(o) { return #x in o; }
        viaEval() { return eval("this.#x"); }
    }
    return Box;
}
const A = make(), B = make(), box = new A();
print(A.has(box), B.has(box), box.viaEval());
for (const source of ["class Bad{#x;#x}", "class Bad{f(){return this.#missing}}",
                      "class Bad{#x;f(){delete this.#x}}"]) {
    try { eval(source); } catch (e) { print(e.name); }
}
const Outer = class Named {
    #π = 17;
    inner() {
        return class {
            read(o) { return o.#\u03c0; }
        };
    }
};
const outer = new Outer(), Inner = outer.inner();
print(Outer.name, typeof Named, new Inner().read(outer));
class Steps {
    #n = 1;
    *#values() { yield this.#n++; yield this.#n; }
    async #read() { return this.#n; }
    run() { print([...this.#values()].join()); return this.#read(); }
}
new Steps().run().then(print);
void 0;
