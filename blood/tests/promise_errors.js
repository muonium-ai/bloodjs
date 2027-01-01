const first = Promise.withResolvers();
const second = Promise.withResolvers();
Promise.any([first.promise, second.promise]).catch(e => {
    print(e instanceof AggregateError, e instanceof Error, Error.isError(e));
    print(e.name, e.errors.join(","), Object.hasOwn(e, "message"), Object.keys(e).length);
});
second.reject("second");
first.reject("first");
Promise.any([]).catch(e => print("empty", e.errors.length));
Promise.any(new Set([Promise.reject("skip"), 17, 23])).then(x => print("winner", x));

const marker = {reason: "failure"};
Promise.try((x, y) => {
    print("called", x, y);
    return {then(resolve) { resolve(x + y); }};
}, 2, 3).then(print);
Promise.try(() => { throw marker; }).catch(e => print(e === marker));
Promise.try(null).catch(e => print(e instanceof TypeError));

const combined = new AggregateError(new Set([1, 2]), "failed", {cause: marker});
const wrapped = new SuppressedError(combined, marker, "cleanup");
print(combined.toString(), combined.cause === marker, combined.errors.join());
print(wrapped.name, wrapped.error === combined, wrapped.suppressed === marker);
print(Object.keys(wrapped).length, Error.isError(Object.create(Error.prototype)));
print("sync");
