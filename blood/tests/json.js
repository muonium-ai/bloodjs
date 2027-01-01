const data = JSON.parse('{"n":2,"skip":5,"a":[0,true,null],"__proto__":{"ok":1}}',
    function (key, value) {
        if (key === "skip") return undefined;
        return typeof value === "number" ? value * 2 : value;
    });
print(Object.hasOwn(data, "__proto__"), Object.getPrototypeOf(data) === Object.prototype);
print(JSON.stringify(data, null, 2));
print(JSON.stringify(data, ["a", "n", "a"]));
const shared = {x: 3, toJSON(key) { return key + this.x; }};
print(JSON.stringify({a:shared, b:shared}, (k,v) => k === "a" ? undefined : v));
print(JSON.stringify([1e-7, -1.23e-6, 1.0000000000000001e18, 1e20, 1e21, NaN, Infinity, undefined]));
const circle = {};
circle.self = circle;
try { JSON.stringify(circle); } catch (e) { print(e instanceof TypeError); }
try { JSON.parse("[1,]"); } catch (e) { print(e instanceof SyntaxError); }
JSON.stringify(JSON.parse('{"b":1,"a":2,"b":3}'))
