using first = { [Symbol.dispose]() { print("first"); } };
await using second = { async [Symbol.asyncDispose]() { await 0; print("second"); } };
print("body");
