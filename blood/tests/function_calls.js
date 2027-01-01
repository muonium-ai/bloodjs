function sum(a, b) {
    return this.offset + a + b;
}
const values = {
    get length() { print("length"); return 2; },
    get 0() { print("first"); return 10; },
    get 1() { print("second"); return 20; }
};
print(sum.apply({offset: 3}, values));
const add = sum.bind({offset: 4}, 1);
print(add.name, add.length, add.call({offset: 0}, 2));
print(Array.prototype.join.call([1, 2], "-"));
print(Object.prototype.hasOwnProperty.call({x: 1}, "x"));

function Point(x, y) {
    this.x = x;
    this.y = y;
}
const Vertical = Point.bind(null, 0);
const p = new Vertical(8);
print(p.x, p.y, p instanceof Point, p instanceof Vertical);
print(Vertical instanceof Function, typeof Vertical.prototype);

const generated = new Function("a", "b", "return a * b");
print(generated.name, generated.length, generated(6, 7));
try { Function("a)", "return 1"); } catch (e) { print(e instanceof SyntaxError); }
