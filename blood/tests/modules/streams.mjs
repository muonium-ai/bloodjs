export async function* items() {
    yield await 20;
    yield Promise.resolve(22);
}
export default async function* () { yield* items(); }
async function sum() {
    let n = 0;
    for await (let x of items()) n += x;
    return n;
}
sum().then(print);
