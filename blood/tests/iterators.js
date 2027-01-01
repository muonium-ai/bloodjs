const calls = [];
function range(end) {
    return {
        [Symbol.iterator]() {
            let i = 0;
            return {
                get next() {
                    calls.push("next");
                    return function() {
                        if (i === end) return {done:true,get value(){throw 99}};
                        return {done:false,value:++i};
                    };
                },
                return(){calls.push("close"+i);return {}}
            };
        }
    };
}
const values = range(3);
print([...values].join(),Array.from(values,x=>x*2).join(),new Uint8Array(values).join());
const [head] = values;
for (const n of values) { if(n===2)break }
try { Array.from(values,()=>{throw 4}) } catch(e){print(e)}
print(head,calls.join());
const entries = {*[Symbol.iterator](){yield ["a",1];yield ["b",2]}};
print(new Map(entries).get("b"), JSON.stringify(Object.fromEntries(entries)),new Set(values).size);
let a = [5,6], it = a.entries();
print(it[Symbol.iterator]()===it,it.next().value.join());
a.push(7);
print([...it].join(),it.next().done,[...a.keys()].join());
a[Symbol.iterator] = function*(){yield 42};
print([...a].join(),new Uint8Array(a).join(),Array.from(a).join());
print([..."a😀"[Symbol.iterator]()].join());
function* forward(source){ return yield* source }
const g = forward({[Symbol.iterator](){return {
    next(x){return x===undefined?{value:3}:{value:x,done:true}},
    throw(e){return {value:e+1}},return(x){return {value:x*2,done:true}}
}}});
print(g.next().value,g.throw(5).value,g.return(11).value);
async function check(){
    const both = {
        [Symbol.iterator](){throw "sync"},
        [Symbol.asyncIterator](){
            let n = 0;
            return {
                async next(){return {value:await ++n,done:n>3}},
                async return(){print(await "closed");return {}}
            };
        }
    };
    for await(const n of both){print(n);if(n===2)break}
    print((await Promise.all(values)).join());
}
void check().catch(e=>print("error",e));
