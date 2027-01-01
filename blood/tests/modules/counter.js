console.log("counter initialized");
export let count = 0;
export function increment() { return ++count; }
export default class Counter {
    current() { return count; }
}
