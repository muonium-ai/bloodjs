print("start", import.meta.url.endsWith("/dynamic.mjs"));
const path = "./awaited.js";
const first = import(path);
const second = import(path);
print("queued");
const a = await first;
const b = await second;
print(a === b, a.value);
try { await import("./missing.js"); } catch (e) { print("caught", e.name); }
