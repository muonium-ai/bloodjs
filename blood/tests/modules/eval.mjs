import {count} from "./counter.js";
let local = 7;
const read = eval("var hidden = 3; () => local + hidden + count");
print(typeof hidden, read(), (0, eval)("typeof local"));
local++;
await Promise.resolve();
print(read(), eval("this") === undefined);
try { eval("undeclared = 1"); } catch (err) { print(err instanceof ReferenceError); }
