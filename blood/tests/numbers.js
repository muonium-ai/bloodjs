print(0o123, 0b1111, 0xABcd, +"0Xf", +"0B10", Number("0o12"));
print(parseInt("  -0xA1fg"), parseInt("zz",36), parseInt("111",2), Number.parseFloat("+3.2e-2x"));
print(Number.isNaN("x"), isNaN("x"), Number.isFinite("7"), isFinite("7"));
print(Number.isSafeInteger(Number.MAX_SAFE_INTEGER), Number.isSafeInteger(2**53), Number.isInteger(Infinity));
print(Math.imul(-1, 17), Math.fround(1/3), Math.sign(-5), Math.trunc(-1.8), Math.log2(8));
for (let n of [0, 2.55, -2.5, 9.999, 1e-7, 1e22, Number.MIN_VALUE]) {
    print(n.toFixed(1), n.toExponential(3), n.toPrecision(5));
}
print((0.1).toString(36), (2.5).toString(3), (65535).toString(16));
try { (1).toFixed(101); } catch (e) { print(e.name); }
42
