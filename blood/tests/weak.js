const target = {}, token = Symbol("token"), ref = new WeakRef(target);
const registry = new FinalizationRegistry(v => print(v.id));
print(ref instanceof WeakRef, ref.deref() === target, Object.prototype.toString.call(ref));
print(registry instanceof FinalizationRegistry, Object.prototype.toString.call(registry));
registry.register(target, 1, token);
registry.register(target, 2, token);
print(registry.unregister(token), registry.unregister(token));
for (const fn of [
    () => WeakRef(target), () => new WeakRef(Symbol.for("key")),
    () => WeakRef.prototype.deref.call({}), () => new FinalizationRegistry(null),
    () => registry.register(target, target), () => registry.register(target, 2, null),
    () => registry.unregister(1), () => FinalizationRegistry.prototype.register.call({}, target)
]) {
    try { fn(); print("unexpected success"); } catch (e) { print(e instanceof TypeError); }
}
registry.register({}, {id: "cleaned"});
std.gc();
print("end");
