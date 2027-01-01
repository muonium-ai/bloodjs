import { fromB } from "./cycle_b.js";
export function fromA() { return "A"; }
console.log(fromB());
