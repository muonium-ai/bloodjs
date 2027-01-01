const trace = [];
const target = {n:2, get twice(){return this.n*2}};
const handler = {
    get(t,k,r) { trace.push("get "+k); return Reflect.get(t,k,r); },
    set(t,k,v,r) { trace.push("set "+k); return Reflect.set(t,k,v,r); },
    has(t,k) { trace.push("has "+k); return k==="extra" || Reflect.has(t,k); },
    deleteProperty(t,k) { trace.push("delete "+k); return Reflect.deleteProperty(t,k); },
    defineProperty(t,k,d) { trace.push("define "+k); return Reflect.defineProperty(t,k,d); },
    getOwnPropertyDescriptor(t,k) { trace.push("desc "+k); return Reflect.getOwnPropertyDescriptor(t,k); },
    ownKeys(t) { trace.push("keys"); return Reflect.ownKeys(t).reverse(); }
};
const p = new Proxy(target,handler);
p.n += 3;
print(p.twice, Reflect.get(p,"twice",{n:9}), "extra" in p);
p.temp = 2;
print(delete p.temp, Object.keys(p).join(), Object.hasOwn(p,"n"));
print(trace.join("|"));
trace.length = 0;
print(Object.values(p).join(),trace.join("|"));
const options = new Proxy({}, {has(t,k){return k==="cause"}, get(){return 42}});
print(new Error("failed", options).cause);
const virtual = new Proxy({},{
    ownKeys(){return ["message"]},
    getOwnPropertyDescriptor(){return {enumerable:true,configurable:true}},
    get(t,k){if(k==="message")return "hello"}
});
print(JSON.stringify(virtual), JSON.stringify({...virtual}), Object.entries(virtual)[0].join());
const base = {};
const wrapped = new Proxy({},{
    setPrototypeOf(t,proto){return Reflect.setPrototypeOf(t,proto)},
    getPrototypeOf(t){return Reflect.getPrototypeOf(t)},
    isExtensible(t){return Reflect.isExtensible(t)},
    preventExtensions(t){return Reflect.preventExtensions(t)}
});
print(Reflect.setPrototypeOf(wrapped,base), Object.getPrototypeOf(wrapped)===base);
print(Object.isExtensible(wrapped), Reflect.preventExtensions(wrapped), Object.isExtensible(wrapped));
function Sum(x,y){this.total=x+y}
const Constructor = new Proxy(Sum,{
    construct(t,args,n) { return Reflect.construct(t,args,n); },
    apply(t,self,args) { return self.offset + args[0] + args[1]; }
});
const result = new Constructor(3,4);
print(result.total, result instanceof Sum, result instanceof Constructor, Constructor.call({offset:1},3,4));
const pair = Proxy.revocable([3,4],{get(t,k,r){return k==="0"?7:Reflect.get(t,k,r)}});
print(Array.isArray(pair.proxy),JSON.stringify(pair.proxy),[...pair.proxy].join());
pair.revoke();
pair.revoke();
try { print(pair.proxy.length) } catch(e) { print(e.name) }
try { print(new Proxy(Object.freeze({x:1}),{get(){return 2}}).x) } catch(e) { print(e.name) }
