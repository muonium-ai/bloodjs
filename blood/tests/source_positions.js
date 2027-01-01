for (const text of ['\n"  \\x"', '\n{ "a": x }', '"\\u12xx"', '"a\nb"', '1e+', '1.', 'true x', '["😺",]']) {
    try { JSON.parse(text); }
    catch (e) {
        print(e.name, e.message, e.fileName, e.lineNumber, e.columnNumber);
        print(e.stack.split("\n").slice(0, 2).join("|"));
    }
}
const defined = eval("\r\n  function sample() {\n    throw Error('sample');\n  } sample");
print(defined.fileName, defined.lineNumber, defined.columnNumber);
try { defined(); } catch (e) {
    print(e.stack.split("\n")[0], Object.keys(e).length);
    e.stack = "changed";
    print(e.stack, Object.hasOwn(e, "stack"));
}
