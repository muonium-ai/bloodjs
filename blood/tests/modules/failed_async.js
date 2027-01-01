print("attempt");
await Promise.reject({ reason: 42 });
