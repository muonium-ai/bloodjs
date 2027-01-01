import data from "../../../examples/message.json" with { type: "json" };
import text from "../../../examples/message.json" with { type: "text" };
console.log(data.tab.join("/"), JSON.parse(text).x, typeof text);
