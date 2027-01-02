class Count extends Iterator {
    constructor() { super(); this.value = 0; }
    next() { return { value: this.value++, done: false }; }
    return() { print("closed", this.value); return {}; }
}
const numbers = new Count();
const pipeline = numbers.drop(1).filter(n => n % 2).map((n,i) => n + i).take(3);
print(numbers.value, pipeline.next().value, pipeline.toArray().join(), numbers.value);
print(Iterator.from("a😀b").toArray().length);
print(Iterator.concat([1, 2], new Set([3, 4])).reduce((a,b) => a+b));
print([1,2].values().flatMap(x => [x,-x]).join("|"));
print([1,2,3].values().some(x=>x===2), [1,2].values().every(x=>x>0));
print([1,2].values().find(x=>x>1), [NaN].values().includes(NaN));
print([1,2,3].values().chunks(2).map(x=>x.join()).join("|"));
print([1,2,3].values().windows(2).map(x=>x.join()).join("|"));
print(Iterator.zip([[1,2],[3]], {mode:"longest",padding:[0,4]}).map(x=>x.join()).join("|"));
print(Iterator.zipKeyed({a:[1,2],b:[3,4]}).map(x=>x.a+x.b).join());
try { Iterator.zip([[1,2],[3]], {mode:"strict"}).toArray(); } catch(e) { print(e.name); }
const log = [];
function* source() { try { yield 1; yield 2; } finally { log.push("outer"); } }
function* inner(n) { try { yield n; yield -n; } finally { log.push("inner"); } }
for (const v of source().flatMap(inner)) { log.push(v); break; }
print(log.join());
let recursive = [1].values().map(() => recursive.next());
try { recursive.next(); } catch(e) { print(e.name, recursive.next().done); }
for (const it of [[].values(), new Map().keys(), new Set().entries(), Iterator.from("x")]) {
    print(it instanceof Iterator, Object.prototype.toString.call(it), it[Symbol.iterator]() === it);
}
const boxed = Object(123n);
print(boxed.valueOf() === 123n, boxed.toString(16), Object.prototype.toString.call(boxed));
