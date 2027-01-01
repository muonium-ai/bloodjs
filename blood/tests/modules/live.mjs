import "./counter.js";
import Counter, { next, count as value } from "./reexports.js";
import * as counter from "./counter.js";
const instance = new Counter();
console.log(value, next(), counter.count, instance.current());
counter.increment();
console.log(value, instance.current(), Object.keys(counter).join(","));
try { counter.count = 90; } catch (e) { console.log(e.name); }
try { value = 90; } catch (e) { console.log(e.name); }
