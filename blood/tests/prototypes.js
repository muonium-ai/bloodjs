function Point(x, y) {
    this.x = x;
    this.y = y;
}
Point.prototype.sum = function () { return this.x + this.y; };
const p = new Point(2, 3);
const q = Object.create(p);
q.x += 7;
print(p.sum(), q.sum(), Object.hasOwn(q, "x"), q.hasOwnProperty("y"));
print(delete q.x, "x" in q, q.sum(), q instanceof Point, q instanceof Object);
print(Point.prototype.constructor === Point, Object.getPrototypeOf(q) === p);
const dict = Object.create(null);
dict.a = undefined;
print("a" in dict, "constructor" in dict);
q.sum()
