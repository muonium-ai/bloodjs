"""Run isolated behavior probes against local QuickJS and BloodJS executables."""
from benchmark import ENGINES, ROOT
import subprocess

PROBES = {
    "Syntax": {
        "optional chaining": "print(({x:4})?.x??0)",
        "logical assignment": "let a=null;a??=5;print(a)",
        "template literals": "let n=2;print(`n=${n}`)",
        "destructuring": "const [a,b]=[1,2];print(a+b)",
        "array spread": "print([0,...[1,2]].join())",
        "rest parameters": "function f(...a){return a.length}print(f(1,2))",
        "default parameters": "function f(a=3){return a}print(f())",
        "BigInt": "print(String(2n**65n))",
        "for-of": "let s=0;for(let x of [1,2])s+=x;print(s)",
        "try/finally": "try{throw 3}catch(e){print(e)}finally{print(4)}",
    },
    "Functions and classes": {
        "closure": "function f(x){return y=>x+y}print(f(2)(3))",
        "bind": "function f(x){return this.n+x}print(f.bind({n:2})(3))",
        "Function": "print(Function('x','return 2*x')(3))",
        "eval": "print(eval('2+3'))",
        "hoisting": "print(f());function f(){return 3}",
        "inheritance": "class A{x=3}class B extends A{f(){return this.x}}print(new B().f())",
        "private fields": "class A{#x=4;get(){return this.#x}}print(new A().get())",
        "getters": "print(({get x(){return 3}}).x)",
        "generator": "function* f(){yield 3}print(f().next().value)",
    },
    "Objects and collections": {
        "map/reduce": "print([1,2].map(x=>x*2).reduce((a,b)=>a+b))",
        "toSorted": "print([2,1].toSorted().join())",
        "Object.keys": "print(Object.keys({a:1}).join())",
        "Object.defineProperty": "print(Object.defineProperty({},'x',{value:2}).x)",
        "Object.assign": "print(Object.assign({},{x:2}).x)",
        "Map": "print(new Map([[1,2]]).get(1))",
        "Set": "print(new Set([1,1]).size)",
        "WeakMap": "let m=new WeakMap(),o={};m.set(o,5);print(m.get(o))",
        "Symbol": "print(typeof Symbol('x'))",
        "Proxy": "print(new Proxy({},{get(){return 2}}).x)",
        "Reflect": "print(Reflect.get({x:2},'x'))",
        "typed arrays": "print(new Uint8Array([257])[0])",
        "DataView": "print(new DataView(new ArrayBuffer(8)).byteLength)",
    },
    "Strings, numbers and dates": {
        "UTF-16": "print('😀'.length,'😀'.codePointAt(0))",
        "normalization": "print('é'.normalize('NFD').length)",
        "regexp captures": "print(/(a+)b/.exec('aab')[1])",
        "lookbehind": "print(/(?<=a)b/.test('ab'))",
        "named captures": "print(/(?<x>a)/.exec('a').groups.x)",
        "JSON": "print(JSON.stringify(JSON.parse('[1,2]')))",
        "toFixed": "print((1.25).toFixed(1))",
        "Math.imul": "print(Math.imul(7,8))",
        "Date": "print(new Date(0).toISOString())",
    },
    "Async": {
        "async/await": "async function f(){return await 3}f().then(print)",
        "async generator": "async function* f(){yield 3}f().next().then(x=>print(x.value))",
        "Promise.all": "Promise.all([1,2]).then(a=>print(a.join()))",
        "Promise.allSettled": "Promise.allSettled([1]).then(a=>print(a[0].status))",
        "Promise.any": "Promise.any([1]).then(print)",
        "Promise.race": "Promise.race([1,2]).then(print)",
    },
}


def run(engine, *args, timeout=15):
    return subprocess.run([engine, *args], cwd=ROOT, capture_output=True, timeout=timeout)


if __name__ == "__main__":
    qjs, blood = ENGINES
    for group, cases in PROBES.items():
        passed, missed = [], []
        for name, source in cases.items():
            ref = run(qjs, "-e", source)
            if ref.returncode or not ref.stdout:
                raise RuntimeError((name, ref.stderr))
            result = run(blood, "-e", source)
            ok = result.returncode == 0 and result.stdout == ref.stdout
            (passed if ok else missed).append(name)
        print(f"| {group} | {len(passed)}/{len(cases)} | {', '.join(passed)} | {', '.join(missed)} |")
    for suite in ("language", "builtin", "closure", "loop", "bigint", "intl"):
        path = f"tests/test_{suite}.js"
        flags = {"builtin": ["--std"], "intl": ["--experimental"]}.get(suite, [])
        ref = run(qjs, *flags, path)
        if suite == "builtin":
            other = run(blood, "--std", "--max-steps", "16000000", path, timeout=60)
        else:
            other = run(blood, path)
        print(path, ref.returncode, other.returncode, other.stderr.decode().splitlines()[:1])
