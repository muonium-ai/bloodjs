function* numbers() {
    yield Promise.resolve(1);
    yield 2;
    return 3;
}
class Items {
    async *values() {
        try {
            const last = yield* numbers();
            yield last;
            yield* [4, Promise.resolve(5)];
        } finally {
            print(await "closed");
        }
    }
}
const source = { async *items() { yield* new Items().values(); } };
async function run() {
    for await (const n of source.items()) {
        if (n === 2) continue;
        print(n);
        if (n === 4) break;
    }
    print("after");
    for await (let ch of "ab") print(ch);
    try {
        for await (const n of [Promise.resolve(6), Promise.reject(7)]) print(n);
    } catch (e) {
        print("caught", e);
    }
    return "done";
}
run().then(print);
print("sync");
42
