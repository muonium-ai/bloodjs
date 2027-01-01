const sparse = [, undefined, 7, , NaN, ,];
print(sparse.length, Object.keys(sparse).join(), sparse.indexOf(undefined), sparse.includes(NaN));
print(sparse.lastIndexOf(7, -3), sparse.at(-4), sparse.includes(undefined, -1));
const copy = sparse.slice(0, -1).reverse();
print(copy.join("|"), Object.keys(copy).join());
copy.copyWithin(1, 0, 4).fill("end", -1);
print(copy.join("|"), Object.keys(copy).join());
let parts = copy.splice(-3, 2, 10, 11, 12);
print(parts.join(), Object.keys(parts).join(), copy.join());
copy.length = 3;
copy.length = 6;
print(copy.join(), Object.keys(copy).join());
const grouped = [{k:2,v:"x"}, {k:1,v:"a"}, {k:2,v:"y"}, {k:1,v:"b"}];
print(grouped.sort((a,b) => a.k-b.k).map(x => x.v).join(""));
const sorted = [, "b", undefined, "a", , 10, 2].sort();
print(sorted.join(), Object.keys(sorted).join());
const input = [1, 2, 3];
const mapped = input.map(function(x, i, a) {
    if (i === 0) { a.push(4); delete a[1]; }
    return x * this.factor;
}, {factor: 2});
print(mapped.join(), Object.keys(mapped).join());
print(mapped.findIndex(x => x === undefined), input.findLast(x => x < 4), input.findLastIndex(x => x > 1));
print([1, , [2, [3, 4]]].flat(Infinity).join(), input.flatMap(x => [x, -x]).join());
function* items() {
    try { yield 2; yield 4; }
    finally { print("closed"); }
}
print(Array.from(items(), (v, i) => v+i).join());
try { Array.from(items(), x => {throw x;}); } catch (err) { print(err); }
print(Array.from("a😀b").length, Array.from({length:3, 1:9}).join(), Array.of(5).length);
print([[1, 2],, [3, 4]].join("-"));
const original = [3,,2,1];
print(original.toSorted((x,y) => x-y).join(), original.toReversed().join());
print(original.toSpliced(-2,1,8,9).with(1,5).join(), original.join());
print(Object.keys(original.with(-1,6)).join());
42
