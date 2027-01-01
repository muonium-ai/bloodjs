async function sum(xs) {
    let n = 0;
    for (let x of xs) {
        try {
            n += await x;
        } catch (err) {
            n += await Promise.resolve(err);
        } finally {
            print("subtotal", await n);
        }
    }
    return n;
}
const plus = async x => (await x) + 1;
const obj = { x: 3, async add(n) { return this.x + await n; } };
class Box {
    async get(n) {
        const inner = async () => this.value + await arguments[0];
        return inner();
    }
}
let box = new Box();
box.value = 4;
sum([1, Promise.reject(2), { then(f) { f(3); } }]).then(print);
plus(4).then(print);
obj.add(7).then(print);
box.get(8).then(print);
(async function () {
    try { throw "reason"; }
    finally { print(await "cleanup"); }
})().catch(print);
print("sync");
42
