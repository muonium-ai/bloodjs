print("dependency", import.meta.main);
export let value = await Promise.resolve(20);
export function add(n) { value += n; }
print("ready", value);
