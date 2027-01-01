print(os.setTimeout.name, os.setTimeout.length, os.clearTimeout.length, os.sleepAsync.length);
let id = os.setTimeout(() => print("cancelled"), 500);
print(id, os.clearTimeout(String(id)), os.clearTimeout(id));
for (const bad of [
    () => os.setTimeout(1, 0),
    () => os.setTimeout(() => {}, Symbol()),
    () => os.sleepAsync(1n),
    () => os.clearTimeout(Symbol())
]) {
    try { bad(); print("unexpected success"); } catch (e) { print(e instanceof TypeError); }
}
const first = os.setTimeout(function() {
    "use strict";
    print("first", this === undefined, arguments.length);
    os.clearTimeout(last);
    Promise.resolve().then(() => print("microtask"));
    os.setTimeout(() => print("nested"), 0);
}, {valueOf() { return -1; }}, "ignored");
os.sleepAsync(0).then(v => print("resolved", v));
const last = os.setTimeout(() => print("cancelled by first"), 0);
print(first, last);
Promise.resolve().then(() => print("before timers"));
std.gc();
