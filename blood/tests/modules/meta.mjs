import {meta, load} from "./meta_source.js";
print(import.meta.main, meta.main, import.meta === meta);
print(import.meta.url.startsWith("file://"), meta.url.endsWith("/meta_source.js"));
print(Object.getPrototypeOf(meta) === null);
const mod = await load();
print(mod.increment(), mod.count);
