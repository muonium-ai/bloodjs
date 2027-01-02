/* Single-scenario reference host. Keep the harness in global script scope
   and preserve the original filename for imports, including self-imports. */
#include <stdio.h>
#include <string.h>
#include "quickjs.h"
#include "quickjs-libc.h"

static const char *phase;

static JSModuleDef *load_module(JSContext *ctx, const char *name,
                                void *opaque, JSValueConst attributes)
{
    if (!strcmp(phase, "parse"))
        phase = "resolution";
    return js_module_loader(ctx, name, opaque, attributes);
}

static JSValue compile(JSContext *ctx, const char *path, int flags)
{
    size_t length;
    uint8_t *source = js_load_file(ctx, &length, path);
    if (!source)
        return JS_ThrowInternalError(ctx, "Cannot read %s", path);
    JSValue code = JS_Eval(ctx, (char *)source, length, path,
                           flags | JS_EVAL_FLAG_COMPILE_ONLY);
    js_free(ctx, source);
    return code;
}

static int run(JSContext *ctx, int argc, char **argv)
{
    int module = !strcmp(argv[2], "module");
    int flags = module ? JS_EVAL_TYPE_MODULE : JS_EVAL_TYPE_GLOBAL;
    if (!strcmp(argv[2], "strict"))
        flags |= JS_EVAL_FLAG_STRICT;
    phase = "harness";
    for (int i = 5; i < argc; i++) {
        JSValue h = compile(ctx, argv[i], JS_EVAL_TYPE_GLOBAL);
        if (JS_IsException(h))
            return 1;
        JSValue result = JS_EvalFunction(ctx, h);
        if (JS_IsException(result))
            return 1;
        JS_FreeValue(ctx, result);
    }
    phase = "parse";
    JSValue code = compile(ctx, argv[4], flags);
    if (JS_IsException(code))
        return 1;
    if (!strcmp(argv[3], "parse")) {
        JS_FreeValue(ctx, code);
        return 0;
    }
    if (module)
        js_module_set_import_meta(ctx, code, 1, 1);
    /* QuickJS links before returning the module evaluation promise.
       A rejection of that promise is a runtime error. */
    phase = module ? "resolution" : "runtime";
    JSValue result = JS_EvalFunction(ctx, code);
    if (JS_IsException(result))
        return 1;
    phase = "runtime";
    if (module)
        result = js_std_await(ctx, result);
    if (JS_IsException(result))
        return 1;
    JS_FreeValue(ctx, result);
    js_std_loop(ctx);
    return 0;
}

int main(int argc, char **argv)
{
    if (argc < 5 || strcmp(argv[1], "--test262"))
        return 2;
    JSRuntime *rt = JS_NewRuntime();
    if (!rt)
        return 2;
    JS_SetMemoryLimit(rt, 512 * 1024 * 1024);
    js_std_init_handlers(rt);
    JSContext *ctx = JS_NewContext(rt);
    if (!ctx)
        return 2;
#ifdef CONFIG_TEMPORAL_INTL
    JS_AddIntrinsicTemporal(ctx);
    JS_AddIntrinsicIntl(ctx);
#endif
    JS_SetModuleLoaderFunc2(rt, NULL, load_module, js_module_check_attributes, NULL);
    JS_SetHostPromiseRejectionTracker(rt, js_std_promise_rejection_tracker, NULL);
    js_std_add_helpers(ctx, 0, NULL);
    int status = run(ctx, argc, argv);
    if (status) {
        JSValue exc = JS_GetException(ctx);
        JSValue ctor = JS_GetPropertyStr(ctx, exc, "constructor");
        JSValue name = JS_GetPropertyStr(ctx, ctor, "name");
        const char *type = JS_ToCString(ctx, name);
        fprintf(stderr, "Test262ErrorPhase %s %s\n", phase, type ? type : "unknown");
        JS_FreeCString(ctx, type);
        JS_FreeValue(ctx, name);
        JS_FreeValue(ctx, ctor);
        JS_Throw(ctx, exc);
        js_std_dump_error(ctx);
    }
    JS_FreeContext(ctx);
    js_std_free_handlers(rt);
    JS_FreeRuntime(rt);
    return status;
}
