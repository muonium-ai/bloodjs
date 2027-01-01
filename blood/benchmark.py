"""Compare release CLIs. Run make qjs blood-release before this script."""
from pathlib import Path
from statistics import median
from time import perf_counter_ns
import argparse
import subprocess

ROOT = Path(__file__).resolve().parents[1]
ENGINES = (ROOT / "qjs", ROOT / "blood/bloodjs")

# Each result is observable. Keep within BloodJS's script instruction budget.
WORK = {
    "Empty script": "",
    "Print 42": "print(6*7)",
    "Integer sum (30k)": "let x=0;for(let i=0;i<30000;i++)x+=i;print(x)",
    "Property updates (10k)": "let o={x:0};for(let i=0;i<10000;i++)o.x+=i;print(o.x)",
    "Function calls (10k)": "function add(a,b){return a+b}let x=0;for(let i=0;i<10000;i++)x=add(x,i);print(x)",
    "Recursive fib(18)": "function f(n){return n<2?n:f(n-1)+f(n-2)}print(f(18))",
    "Array map/reduce (2k)": "let a=[];for(let i=0;i<2000;i++)a.push(i);print(a.map(x=>x*2).reduce((s,x)=>s+x,0))",
    "JSON round trips (1k)": "let a={id:7,items:[1,2,3],ok:true};for(let i=0;i<1000;i++)a=JSON.parse(JSON.stringify(a));print(a.items[2])",
    "RegExp tests (2k)": "let r=/^[a-z]+[0-9]+$/,s=0;for(let i=0;i<2000;i++)s+=r.test('example42');print(s)",
    "Promise chain (500)": "let p=Promise.resolve(0);for(let i=0;i<500;i++)p=p.then(x=>x+1);p.then(print)",
}


def measure(label, source, runs, baseline=None):
    samples = [[], []]
    expected = {}
    for i in range(runs + 3):
        order = (source,) if baseline is None else (source, baseline)
        if i % 4 >= 2:
            order = order[::-1]
        for j in (i % 2, 1 - i % 2):
            delta = 0
            for script in order:
                start = perf_counter_ns()
                proc = subprocess.run([ENGINES[j], "-e", script], capture_output=True, timeout=15)
                elapsed = (perf_counter_ns() - start) / 1e6
                if proc.returncode or proc.stderr:
                    raise RuntimeError((label, ENGINES[j], proc.stderr))
                if proc.stdout != expected.setdefault(script, proc.stdout) or (script and not proc.stdout):
                    raise ValueError((label, expected[script], proc.stdout))
                delta += elapsed if script == source else -elapsed
            if i >= 3:
                samples[j].append(delta)
    q, b = map(median, samples)
    ratio = f"{b/q:.2f}×" if min(q,b) > 0 else "unresolved"
    print(f"| {label} | {q:.3f} | {b:.3f} | {ratio} |", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--runs", type=int, default=21)
    args = parser.parse_args()
    print("| Workload | QuickJS ms | BloodJS ms | BloodJS / QuickJS |")
    print("|---|---:|---:|---:|")
    for label, source in WORK.items():
        measure(label, source, args.runs)
    print("\nPaired differences against the same loop with zero iterations")
    print("| Workload | QuickJS ms | BloodJS ms | BloodJS / QuickJS |")
    print("|---|---:|---:|---:|")
    for label, source in WORK.items():
        if "i<" in source:
            measure(label, source, args.runs, source.replace("i<", "i<0*"))
