import { count, increment } from "./counter.js";
Promise.resolve().then(() => print("job", increment())).then(() => print("live", count));
print("main", count);
