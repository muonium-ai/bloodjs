const log = [];
function resource(id) {
    return { [Symbol.dispose]() { log.push(id); } };
}
function early() {
    using a = resource("a"), b = resource("b");
    for (using item of [resource(1), resource(2)]) {
        if (log.length === 0) continue;
        return "done";
    }
}
print(early(), log.join());
const stack = new DisposableStack();
stack.defer(() => log.push("defer"));
stack.adopt("adopt", x => log.push(x));
const other = stack.move();
print(stack.disposed, other.disposed, other[Symbol.dispose] === other.dispose);
other.dispose();
print(log.join());
async function cleanup() {
    await using a = { [Symbol.asyncDispose]() { return Promise.reject("cleanup"); } };
    throw "body";
}
cleanup().catch(e => print(e.name, e.error, e.suppressed));
void 0;
