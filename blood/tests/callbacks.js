const scale = n => x => x * n;
const values = [1, 2, 3, 4].map(scale(3)).filter(x => x % 2 === 0);
values.forEach((v, i) => { print(i, v); });
values.reduce((sum, v) => sum + v, 0)
