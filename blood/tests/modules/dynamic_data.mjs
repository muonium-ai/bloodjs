const json = await import("../../../examples/message.json", { with: { type: "json" } });
const text = await import("../../../examples/message.json", { with: { type: "text" } });
print(json.default.tab.join("/"), JSON.parse(text.default).x, typeof text.default);
