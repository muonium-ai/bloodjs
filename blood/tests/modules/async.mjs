export async function twice(n) { return 2 * await n; }
export default async function () { return await twice(4); }
twice(3).then(print);
print("sync");
export function* steps() { yield twice(5); yield 12; }
Promise.all(steps()).then(a => print(a.join(",")));
