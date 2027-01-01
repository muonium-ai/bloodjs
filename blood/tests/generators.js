function* inner(n) {
    try {
        const x = yield n;
        yield x * 2;
    } catch (err) {
        yield err;
    } finally {
        print("cleanup");
    }
    return 7;
}
function* outer() {
    const result = yield* inner(1);
    yield* [result, 8];
    yield* "xy";
    return 9;
}
const g = outer();
print(JSON.stringify(g.next()), JSON.stringify(g.next(4)));
print(JSON.stringify(g.throw("caught")));
for (const item of g) print("item", item);
print(g.next().done);
const obj = { *items() { try { yield 3; } finally { yield 4; } } };
const it = obj.items();
print(JSON.stringify(it.next()), JSON.stringify(it.return(5)), JSON.stringify(it.next()));
class List {
    static *values() { yield 10; yield Promise.resolve(11); }
}
Promise.all(List.values()).then(a => print(a.join(",")));
function first() { for (let v of inner(42)) return v; }
first()
