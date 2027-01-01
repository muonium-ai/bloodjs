const obj = {
    tag(parts, arg) {
        print(this === obj, arg === obj, parts[0] === undefined, parts.raw[0]);
        return parts;
    }
};
function capture() { return (obj.tag)`\xGG${obj}end`; }
const parts = capture();
print(parts === capture(), Object.isFrozen(parts), Object.isFrozen(parts.raw));
print(JSON.stringify(Object.getOwnPropertyDescriptor(parts, "raw")));
print(String.raw`\n${42}\u{110000}`);
const raw = {
    length: 3,
    get 0() { print("first"); return "a"; },
    get 1() { print("second"); return "b"; },
    2: "c"
};
String.raw({raw}, {toString() { print("substitution"); return "!"; }});
print(String.raw.name, String.raw.length, String.raw.call(null, {raw: ["a", "b"]}, 1));
