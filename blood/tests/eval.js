var visible = 1;
function lookup(visible) {
    const indirect = eval;
    print(eval("visible"), (eval)("visible"), indirect("visible"),
          (0, eval)("visible"), eval?.("visible"), ({eval}).eval("visible"));
    eval("var extra = arguments[0] + 1; let secret = 2; function read() { return extra + secret; }");
    print(typeof secret, extra, read());
    return read;
}
const read = lookup(7);
print(read(), typeof extra, eval.name, eval.length);
function isolated() {
    "use strict";
    let n = 2;
    eval("n += 1; var local = 4");
    print(n, typeof local);
}
isolated();
const marker = {};
print(eval(marker) === marker, eval(17), eval(), eval(""));
try { eval("throw marker"); } catch (e) { print(e === marker); }
try { eval("return 2"); } catch (e) { print(e instanceof SyntaxError); }
try { eval("var marker"); } catch (e) { print(e instanceof SyntaxError); }
print(eval("let n=0; for(let i=0;i<3;i++,n+=2){} n"));
let a = 0;
print((a++, a++, a), [5, 6][0, 1], eval("1,2,3"));
