print(early(4));
function early(n) {
    return even(n);
    function even(i) { return i === 0 || odd(i - 1); }
    function odd(i) { return i !== 0 && even(i - 1); }
}

let factorial = function recur(n) {
    return n < 2 ? 1 : n * recur(n - 1);
};
const saved = factorial;
factorial = null;
print(saved.name, saved(5), typeof recur);

function* values() { yield 2; yield 3; }
const collect = (first, ...tail) => [first, ...tail];
print(collect.length, collect(0, 1, ...values(), 4, ...'56').join());
const sparse = [, ...[, 1], , 3];
print(sparse.length, Object.keys(sparse).join(), sparse.join('-'));

class Parent {
    constructor(...items) { this.items = items; }
}
class Child extends Parent {
    constructor(first, ...more) { super(first, ...more, 'end'); }
    show(...extra) { return [...this.items, ...extra].join(':'); }
}
const child = new Child(...[1, 2]);
print(child.show(...[3, 4]));
print(Function('a', '...rest', 'return a + rest.length')(5, 2, 3));
