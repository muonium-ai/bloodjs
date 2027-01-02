const b = new ArrayBuffer(8, {maxByteLength: 24});
const fixed = new Uint16Array(b, 2, 2), tracking = new Uint16Array(b, 2);
const tail = tracking.subarray(1);
const data = new DataView(b, 1, 4);
fixed.set([100, 200]);
for (const n of [8, 12, 5, 1, 0, 9, 24]) {
    b.resize(n);
    print(b.resizable, b.maxByteLength, b.byteLength, fixed.byteOffset, fixed.length,
          tracking.byteOffset, tracking.length, tail.length, tracking[0], tracking[1]);
    try { print(data.byteLength, data.getUint16(1, true)); } catch (e) { print(e.name); }
}
const large = new BigUint64Array(b);
large[0] = (1n << 64n) - 1n;
b.resize(6);
b.resize(16);
print(large.join());
const moved = b.transfer(12);
// Detached maxByteLength differs in QuickJS and is covered in binary_tests.blood.
print(b.detached, b.resizable, moved.resizable, moved.maxByteLength, large.length);
const plain = moved.transferToFixedLength();
print(plain.resizable, plain.maxByteLength, plain.byteLength);
for (const act of [() => plain.resize(3), () => b.resize(1),
                   () => new ArrayBuffer(2, {maxByteLength: 1}),
                   () => new ArrayBuffer(0, {maxByteLength: 0}).resize(1)]) {
    try { act(); print("accepted"); } catch (e) { print(e.name); }
}
const tiny = new ArrayBuffer(4, {maxByteLength: 8});
const offsetView = new DataView(tiny, 2);
tiny.resize(1);
print(offsetView.byteLength, offsetView.byteOffset);
tiny.resize(7);
print(offsetView.byteLength, offsetView.byteOffset);
