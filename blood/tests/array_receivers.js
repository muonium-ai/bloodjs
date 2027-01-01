const events = [];
const a = new Proxy([1,,3,4], {
    get(t,k,r) { events.push("get " + k); return Reflect.get(t,k,r); },
    has(t,k) { events.push("has " + k); return k in t; },
    set(t,k,v,r) { events.push("set " + k); return Reflect.set(t,k,v,r); },
    defineProperty(t,k,d) { events.push("define " + k); return Reflect.defineProperty(t,k,d); },
    deleteProperty(t,k) { events.push("delete " + k); return delete t[k]; }
});
print(a.copyWithin(1,0,3) === a, events.join());
const data = {0:"a", 2:"b", length:3};
print(Array.prototype.reverse.call(data) === data, Array.prototype.slice.call(data).join());
print(Array.prototype.push.call(data, 12),Array.prototype.pop.call(data),data.length);
