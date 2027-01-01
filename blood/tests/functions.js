function fib(n) {
    if (n < 2) return n;
    return fib(n - 1) + fib(n - 2);
}
const values = [];
for (let i = 0; i < 12; i++) values.push(fib(i));
console.log(values.join(", "));
values[11]
