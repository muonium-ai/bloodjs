let reason;
try { await import("./failed_async.js"); }
catch (e) { print("caught", e.reason); reason = e; }
try { await import("./failed_async.js"); }
catch (e) { print("repeated", e === reason); }
