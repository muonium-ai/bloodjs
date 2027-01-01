function /* original */ f (x = 1) { return x; }
class Example {
    constructor() { this.n = 5; }
    static twice(x) { return x * 2; }
    get value() { return this.n; }
}
const obj = { *items() { yield 1; }, async run() { return 2; } };
const arrow = (x => /* unicode */ "λ" + x /* outside */);
for (const fn of [f, Example, Example.twice, obj.items, obj.run, arrow,
                  Object.getOwnPropertyDescriptor(Example.prototype, "value").get,
                  eval("(x => x + 1)"), Function("a", "b", "return a+b"),
                  f.bind(null), new Proxy(f, {}), Object, Math.max]) {
    print(JSON.stringify(Function.prototype.toString.call(fn)));
}
