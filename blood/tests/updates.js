let trace = "";
const obj = {
    n: 4,
    get x() { trace += "G"; return this.n; },
    set x(v) { trace += "S"; this.n = v; }
};
function receiver() { trace += "R"; return obj; }
function key() { trace += "K"; return "x"; }
function value() { trace += "V"; return 3; }
receiver()[key()] += value();
print(trace, obj.n);
let i = 0;
const a = [true, 8, 15];
print(a[i++]++, --a[i++], a[i] %= 4, i, a.join(","));
function capture() { return () => arguments[0] + arguments.length; }
capture(12, 9)()
