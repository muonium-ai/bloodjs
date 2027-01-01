const tiny = Number.MIN_VALUE, huge = Number.MAX_VALUE;
for (const values of [[], [-0], [-0, 0], [huge, huge, -huge], [huge, huge],
                      [1e30, 2, -1e30], [tiny, tiny], [Infinity, -Infinity],
                      [1, 2**-53], [1, 2**-53, tiny], [1, 2**-53, -tiny],
                      [-1, -(2**-53), -tiny], [NaN, -Infinity]]) {
    const result = Math.sumPrecise(values);
    print(result, 1/result);
}
print(Math.hypot(3e-200, 4e-200), Math.hypot(3e200, 4e200), Math.hypot(NaN, Infinity));
