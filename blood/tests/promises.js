const start = new Promise((resolve, reject) => {
    print("executor");
    resolve(4);
    reject(5);
});
start.then(x => { print("first", x); return x + 1; }).then(x => print("next", x));
start.then(x => print("second", x));
Promise.resolve({ then(resolve) { print("adopt"); resolve("adopted"); } }).then(print);
Promise.reject("problem").catch(e => { print("caught", e); return 9; })
    .finally(() => print("finally")).then(print);
Promise.all([start, 7, Promise.resolve(2)]).then(a => print("all", a.join(",")));
Promise.allSettled([Promise.reject("bad"), 8]).then(a => print(JSON.stringify(a)));
Promise.race([start, Promise.resolve(6)]).then(x => print("race", x));
print("sync", start instanceof Promise, Promise.resolve(start) === start);
const deferred = Promise.withResolvers();
deferred.promise.then(x => print("deferred", x));
deferred.resolve(Promise.resolve(42));
deferred.reject("ignored");
42
