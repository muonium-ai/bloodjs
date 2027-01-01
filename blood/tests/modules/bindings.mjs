export const {value: count, items: [first, ...rest]} = {value: 2, items: [3,4,5]};
export function describe({label = 'count'} = {}) { return `${label}=${count}`; }
print(describe(), first, rest.join());
for await (const [x, y = x] of [[1], [2, 3]]) print(x + y);
