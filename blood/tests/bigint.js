const a = 0xffffffffffffffffffffffffn, b = -(2n ** 70n + 19n);
print(a,b,typeof a,Boolean(0n),a.valueOf()===a);
for (const x of [a,b,0n,-1n,1n]) {
    print(x+b,x-b,x*b,x/b,x%b);
    print(~x,x&b,x|b,x^b,x<<35n,x>>35n,x<<-3n);
    print(x.toString(2),x.toString(16),x.toString(36));
    print(BigInt.asIntN(65,x),BigInt.asUintN(65,x));
}
let counter = {n:a};
print(counter.n++,--counter.n,counter.n);
print(BigInt(1e30), BigInt(true), BigInt(" 0o77 "), BigInt("0b11"));
print(9007199254740993n > 9007199254740992, 0n == false, 0n == null, 1n === 1);
print(new Set([a,BigInt(String(a)),1,1n]).size);
print(JSON.stringify({a,b},(k,v)=>typeof v==="bigint"?String(v):v));
for (const f of [()=>+a,()=>a+1,()=>a/0n,()=>a>>>0n,()=>JSON.stringify(b),
                 ()=>BigInt("1.2"),()=>BigInt(0.1),()=>2n**-1n,()=>new BigInt(1)]) {
    try { f() } catch(e) { print(e.name) }
}
let first, second, rest;
const input = [a, {n:b}, 1n, 2n];
print(([first,{n:second},...rest]=input)===input, first, second, rest.join());
({first,second=42n}={first:b});
print(first,second);
