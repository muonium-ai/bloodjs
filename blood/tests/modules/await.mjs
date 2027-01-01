import {value, add} from "./awaited.js";
import {count} from "./counter.js";
print("main", import.meta.main, import.meta === import.meta, value, count);
add(await 2);
const again = await import("./awaited.js");
print("live", again.value, value);
for await (const n of [Promise.resolve(1), 2]) print(n);
