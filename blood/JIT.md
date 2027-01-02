# BloodJS JIT compiler proposal

This design starts from BloodJS at `fb8aeea`. The JIT, flags and performance
figures below are proposals. No native execution or speedup has been verified.

## First milestone

Compile a hot numeric loop to ARM64 on Apple Silicon. Keep the interpreter
available on every platform and make native execution opt-in until it passes
correctness and performance checks. This work can proceed alongside QuickJS
compatibility improvements.

```js
function sum(n) {
    let total = 0;
    let i = 0;
    while (i < n) {
        total += i;
        i++;
    }
    return total;
}
print(sum(10000)); // 49995000
```

Run this fixture with QuickJS and with both BloodJS execution modes. Require
identical output and a nonzero native iteration count on a supported host.
Measure compilation time separately from execution time. Repeat with a low
instruction budget to verify that the same limit is enforced.

## Execution tiers

1. **Interpreter.** Keep the [parser and bytecode](compiler.blood) and
   [VM dispatch loop](vm.blood#L98). Count backward jumps and function calls.
2. **Baseline JIT.** Translate eligible bytecode regions into a small typed,
   register-oriented intermediate representation (IR). Emit native code for
   bounded batches of numeric iterations.
3. **Optimizing JIT.** Use measured type profiles to specialize functions,
   eliminate redundant operations and eventually inline selected calls.

Start profiling at the [jump instruction](vm.blood#L291). Count a backward
jump when the target is at or before the current instruction. Preserve the
original instruction index because dispatch advances the program counter
before executing the opcode. Tune these starting thresholds with benchmarks.

| Event | Proposed threshold |
| --- | ---: |
| Loop back edges before baseline compilation | 100 |
| Calls before considering a function | 500 |
| Iterations before optimizing compilation | 10,000 |
| Failed compilations before backing off at a site | 3 |

## Lowering and fallback

For `total += i`, lower stack loads, addition and assignment into operations
like the following. This is illustrative IR.

```text
r0 = GuardNumber(total)
r1 = GuardNumber(i)
r2 = AddF64(r0, r1)
Store(total, r2)
```

Start with numeric locals, constants, arithmetic, comparisons and branches.
Add bitwise operations and floating-point specialization with tests for
JavaScript conversions, overflow, negative zero, NaN and infinities. Reject
regions with calls, observable property access, captured bindings or
unsupported control flow until their effects can be preserved.

- Guard inputs before entering native code. If a number becomes a string,
  resume in the interpreter so `+` can perform concatenation.
- On each exit, restore the program counter, operand stack, locals, result
  and remaining instruction budget. Never replay committed side effects.
- Charge the same bytecode cost as the interpreter. Return before a batch
  exceeds the budget and let the interpreter execute any partial iteration.
- Keep native batches free of heap references and allocation initially.
  [GC compacts bytecode](gc.blood#L201), so invalidate or relocate cached
  code and counters before reusing instruction indices.
- Cap native code memory and record rejected compilations and exits.
  Unsupported hosts and failed code publication must retain the interpreter.

## Backend and platform plan

Prefer an emitter in Blood with a narrow platform execution layer. First
verify the installed Blood toolchain can support the necessary calling
convention and executable memory API. Prototype a fixed arithmetic function
before connecting the VM. LLVM offers mature optimization at the cost of
a larger dependency. Cranelift offers multiple targets with Rust integration.

| Platform | Planned order |
| --- | --- |
| macOS ARM64 | First prototype |
| Linux x86-64 | Second backend |
| Linux ARM64 | Follow-up |
| macOS x86-64 and Windows x86-64 | Later |
| WebAssembly | Interpreter initially |

Follow [Apple's JIT guidance](https://developer.apple.com/documentation/apple-silicon/porting-just-in-time-compilers-to-apple-silicon)
for `MAP_JIT`, applicable entitlements, write protection and instruction-cache
invalidation. Keep writable and executable access separate. Respect host
policy and allow the host to disable native execution.

[Blood Browser's native tier](https://github.com/context-dot-dev/blood-browser/blob/main/docs/JS-JIT.md)
is a useful reference for hot arithmetic loops, array callbacks and fallback.
The reviewed implementation targets Linux x86-64. BloodJS would start on
macOS ARM64 and investigate general function compilation later.

## Proposed files and CLI

| Files under blood/ | Responsibility |
| --- | --- |
| `jit.blood`, `jit_profile.blood`, `jit_stats.blood` | Dispatch, counters and diagnostics |
| `jit_ir.blood`, `jit_lower.blood`, `jit_optimize.blood` | Typed operations, translation and optimization |
| `jit_registers.blood`, `jit_arm64.blood`, `jit_x86_64.blood` | Register allocation and native emission |
| `jit_memory.blood`, `jit_cache.blood`, `jit_deopt.blood` | Publication, lifetime and interpreter recovery |
| `jit_tests.blood`, `tests/jit_*.js` | Unit and differential tests |

```sh
# Proposed flags
bloodjs --jit benchmark.js
bloodjs --no-jit benchmark.js
bloodjs --jit-trace benchmark.js
bloodjs --jit-stats benchmark.js
bloodjs --jit-dump-ir benchmark.js
bloodjs --jit-threshold 100 benchmark.js
```

Report hot sites, compiled loops, native iterations, refusals, exits,
compilation time and code-cache bytes. Cover arithmetic, loops, arrays,
functions and deoptimization. Compare results and errors against QuickJS
and the interpreter. Check budget exhaustion and GC between evaluations.

## Benchmark goals

These aspirational speedups are relative to the BloodJS interpreter.
Record cold and warm timings on the same host, including compilation costs
in end-to-end runs. Measure interpreter-only overhead from profiling too.

| Workload | Target speedup |
| --- | ---: |
| Integer loops | 10–50× |
| Floating-point arithmetic | 5–20× |
| Numeric arrays | 5–15× |
| Function-heavy code | 2–5× |
| Property access | 2–5× |
| General JavaScript | 1.5–4× |

Profile before pursuing NaN boxing, hidden classes, inline caches or explicit
VM frames. Later compiler work could include constant folding, register
allocation improvements, inlining and loop-invariant code motion.

## Preliminary effort

These optimistic estimates cover a limited JIT and early optimizations.
They exclude a production-grade general optimizing compiler. Revisit them
after validating the native interface and measuring the first loop.

| Phase | Estimated Blood lines | Development hours |
| --- | ---: | ---: |
| Profiling | 200–400 | 1–3 |
| Typed IR and lowering | 500–1,000 | 4–8 |
| ARM64 emitter | 600–1,200 | 6–12 |
| Executable memory integration | 200–500 | 4–12 |
| Numeric loops | 500–1,000 | 4–12 |
| Guards and deoptimization | 500–1,000 | 6–16 |
| x86-64 emitter | 600–1,200 | 6–12 |
| Optimization passes | 800–2,000 | 12–36 |
| Testing and stabilization | 1,000–2,000 | 16–48 |
| **Total** | **4,900–10,300** | **59–159** |
