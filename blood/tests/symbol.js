const left = Symbol("id"), right = Symbol("id"), shared = Symbol.for("id");
print(left, String(left), typeof left, left === right, shared === Symbol.for("id"));
print(Symbol.keyFor(shared), Symbol.keyFor(left), Symbol().description === undefined, Symbol("").description === "");
const obj = {[left]:4, name:"first", [right]:6, 2:"index", ["__proto__"]:9};
obj[left] += 3;
Object.defineProperty(obj,shared,{value:"hidden"});
const show = o => Reflect.ownKeys(o).map(k=>k===left?"left":k===right?"right":k===shared?"shared":k).join();
print(show(obj),Object.keys(obj).join(),Object.getOwnPropertyNames(obj).join());
print(Object.getOwnPropertySymbols(obj).length, obj[left], obj[right], obj[shared]);
print(show({...obj}),show(Object.assign({},obj)),show(Object.getOwnPropertyDescriptors(obj)));
print(Object.fromEntries([[left,8]])[left],Object.hasOwn(obj,shared),obj.propertyIsEnumerable(left));
const {name,...rest} = obj;
print(show(rest),JSON.stringify([obj,left,{s:right}]));
const calls = [];
const p = new Proxy(obj,{
  get(t,k,r){calls.push(k===left);return Reflect.get(t,k,r)},
  has(t,k){calls.push(k===right);return Reflect.has(t,k)},
  ownKeys(t){return Reflect.ownKeys(t).reverse()}
});
print(p[left],right in p,show(p),calls.join());
const special = {
  [Symbol.toStringTag]:"Special",
  [Symbol.toPrimitive](hint){return hint==="number"?42:hint},
  [Symbol.hasInstance](v){return v===shared}
};
print(Object.prototype.toString.call(special), String(special), +special, special+"!",shared instanceof special);
const wrapped = Object(shared);
print(wrapped.valueOf()===shared,wrapped==shared,wrapped.description,wrapped.toString(),wrapped instanceof Symbol);
print(new WeakSet([left]).has(left),new Map([[left,1],[right,2]]).size);
for (const f of [()=>left+"",()=>Number(left),()=>Symbol.keyFor(1),()=>new Symbol(),
                 ()=>new WeakMap([[shared,0]]),()=>[left].join(),()=>String(wrapped)]) {
  try { f() } catch(e) { print(e.name) }
}
