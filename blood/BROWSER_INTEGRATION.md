# Integrating BloodJS into Blood Browser

This proposal uses BloodJS at `16124d1` and the reviewed
[Blood Browser sources](https://github.com/context-dot-dev/blood-browser).
The browser links track its main branch. The integration and engine selection
flag are proposed work.

## First milestone

Run this page through Blood Browser's HTML parser with BloodJS executing
the inline script.

```html
<html>
<body>
  <h1 id="title">Original</h1>
  <script>
    document.getElementById("title").textContent = "Running on BloodJS";
  </script>
</body>
</html>
```

Verify that the serialized DOM and rendered heading both show
`Running on BloodJS`. Run the same fixture with the original engine and
compare results. Check that repeated lookups return the same JavaScript
object, missing IDs return `null`, and a retained node survives garbage
collection. Closing the page must release the host references.

## Where the browser and engine meet

Blood Browser has its own [JavaScript engine](https://github.com/context-dot-dev/blood-browser/blob/main/docs/ARCHITECTURE.md).
It compiles functions on demand into register bytecode and uses
[64-bit values](https://github.com/context-dot-dev/blood-browser/blob/main/pkg/engine/js/value.blood).
BloodJS uses a stack VM and a [tagged value type](value.blood). Both are
written in Blood, but their values, callbacks and ownership rules differ.

- [Page](https://github.com/context-dot-dev/blood-browser/blob/main/pkg/engine/web/page.blood)
  manages multiple JavaScript runtimes and their lifetimes.
- [Runtime](https://github.com/context-dot-dev/blood-browser/blob/main/pkg/engine/js/runtime.blood#L152)
  owns a [web.Host](https://github.com/context-dot-dev/blood-browser/blob/main/pkg/engine/web/host.blood)
  and dispatches native calls through engine-specific modules.
- [DOM mutation helpers](https://github.com/context-dot-dev/blood-browser/blob/main/pkg/engine/web/dom_mutate.blood#L90)
  accept the original runtime directly. They maintain browser state such
  as observers, ranges and custom elements. An adapter must preserve those
  effects when JavaScript changes the tree.

## Proposed design

Keep BloodJS independently usable as a library and CLI. Put the browser
adapter in a separate browser fork under `pkg/engine/bloodjs/`. Keep the
original engine available for comparison. Reuse the browser's HTML parser,
DOM, CSS, layout, rendering, networking and automation layers.

Start with a build-time engine choice. For the first fixture, trace the
minimum path from script execution through node lookup and text mutation.
Extract shared host operations where the existing bindings depend on
`js.Runtime`. Once both engines can use the same browser interfaces,
consider exposing the choice through the CLI.

```sh
# Proposed interface
blood-browser --js-engine=native https://example.com
blood-browser --js-engine=bloodjs https://example.com
```

### BloodJS embedding API

The following entry points already exist at the reviewed revision.

| Capability | Public functions |
| --- | --- |
| [Contexts and properties](context.blood) | `JS_NewContext`, `JS_GetProperty`, `JS_SetProperty`, `JS_SetInstructionLimit`, `JS_TakeOutput` |
| [Evaluation](vm.blood) | `JS_Eval`, `JS_EvalScript` |
| [Jobs](promises.blood) | `JS_ExecutePendingJob`, `JS_RunJobs`, `JS_TakeUnhandledRejections` |
| [Garbage collection](gc.blood) | `JS_RunGC`, `JS_GetGCStats` |
| [Modules](modules.blood) and [dynamic imports](dynamic_import.blood) | `JS_EvalModule`, `JS_ExecuteModuleJob`, `JS_RunModuleJobs` |

The existing host property helpers access data directly. Browser bindings
also need accessor calls, exception propagation and callbacks into script.
The following names describe proposed public APIs.

| Capability | Proposed functions |
| --- | --- |
| Global and object creation | `JS_GetGlobalObject`, `JS_NewObject`, `JS_NewArray` |
| Native bindings | `JS_NewNativeFunction`, `JS_RegisterClass`, `JS_DefineProperty`, `JS_DefineGetterSetter`, `JS_SetPrototype` |
| Host object identity | `JS_SetOpaque`, `JS_GetOpaque` |
| Callback invocation | `JS_Call`, `JS_CallConstructor` |
| Persistent references | `JS_RetainValue`, `JS_ReleaseValue` |
| Errors | `JS_Throw`, `JS_GetException` |
| Loading and resource limits | `JS_SetModuleLoader`, `JS_SetMemoryLimit`, `JS_SetInterruptHandler` |

### Browser adapter responsibilities

1. **DOM identity.** Associate each wrapper with its realm, document and
   node ID. Reuse live wrappers. Route setters through the browser's
   mutation helpers and translate errors into browser exceptions.
2. **Events and lifetime.** Keep listeners, pending promises and automation
   handles reachable through GC. Release them when removed or when their
   realm is destroyed. Handle JavaScript re-entry during native calls.
3. **Scheduling.** Let the browser schedule timers, network completions and
   event dispatch. Run promise jobs at browser microtask checkpoints and
   report unhandled rejections.
4. **Modules and isolation.** Resolve imports against document and module
   URLs. Use browser fetch and origin policies. Keep filesystem access out
   of page scripts. Account for navigation, frames, windows and workers.
5. **Resource limits and automation.** Enforce heap and wall-clock limits
   alongside the instruction budget. Support CDP evaluation, exceptions,
   remote object inspection and handle release. Test Playwright, Puppeteer
   and WebDriver clients against both engines.

## Implementation sequence and preliminary effort

These are optimistic planning estimates based on the initial port's pace.
No browser integration has been benchmarked. The largest uncertainty is
how many web bindings directly manipulate engine internals. Re-estimate
after the first fixture and an inventory of those dependencies.

| Phase | Estimated development hours |
| --- | ---: |
| Reusable library and embedding API | 4–8 |
| Browser build and engine selection | 4–12 |
| Basic Window, Document and DOM bindings | 8–16 |
| Events, timers, promises and microtasks | 8–16 |
| Fetch, URL-based modules and storage | 8–20 |
| GC, realms and lifecycle management | 16–32 |
| Automation and CDP integration | 12–24 |
| Compatibility testing and stabilization | 24–72 |
| **Total** | **84–200** |

The original working targets assumed sustained AI-assisted development
at the initial port's pace. Allow 1–2 days for the proof of concept,
3–5 days for common DOM APIs and 1–3 weeks for broad integration. Production
readiness depends on compatibility, isolation and stability testing.

## Performance follow-up

Benchmark identical pages and hardware with both engines. Record startup,
script execution time, peak memory and rendered output. Evaluate compact
values, hidden classes, inline caches, explicit VM frames, rope strings
and lazy compilation before considering register bytecode or a JIT.
Record whether the browser's [optional native tier](https://github.com/context-dot-dev/blood-browser/blob/main/docs/JS-JIT.md)
was active for each comparison.
