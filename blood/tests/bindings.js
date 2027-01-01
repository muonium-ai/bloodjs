const source = {pair: [3, , 5, 6], label: "row", extra: true};
const {pair: [a, b = a + 1, ...tail], label: name, ...rest} = source;
print(`${name}: ${a},${b},${tail.join(",")} (${JSON.stringify(rest)})`);
const format = ({n = 2} = {}, scale = n + 1, ...tags) =>
    `value=${n * scale}, ${tags.join(" ")}`;
print(format(), format({n: 5}, undefined, "a", "b"), format.length);
for (const [key, value] of Object.entries(rest)) print(`${key}=${value}`);
function* pairs() {
    try { yield [7, 9]; yield [2, 3]; }
    finally { print("closed"); }
}
const [[x, y]] = pairs();
print(`sum=${`(${x + y})`}`, `escaped \${x} \``);
print(Function("x", "y=x+1", "return y")(6));
