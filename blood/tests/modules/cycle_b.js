import { fromA } from "./cycle.mjs";
const prefix = fromA();
export function fromB() { return prefix + "B"; }
