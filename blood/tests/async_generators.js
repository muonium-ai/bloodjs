async function* stream() {
    print("start");
    try {
        const n = yield Promise.resolve(2);
        yield await n;
        yield Promise.reject("bad");
    } catch (e) {
        yield e;
    } finally {
        print(await "cleanup");
    }
    return Promise.resolve(9);
}
const g = stream();
function report(step) { print(step.value, step.done); }
g.next().then(report);
g.next(4).then(report);
g.next().then(report);
g.next().then(report);
g.next().then(step => {
    report(step);
    return g.return(Promise.resolve(12));
}).then(step => {
    report(step);
    return g.throw("closed");
}).catch(print);
print("sync");
42
