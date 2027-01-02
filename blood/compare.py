"""Compare BloodJS with the local QuickJS build, optionally using Muon JS fixtures."""
import json
from pathlib import Path
import re
import shlex
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
BLOODJS = ROOT / "blood/bloodjs"
QJS = ROOT / "qjs"


def run(*args, timeout=15):
    result = subprocess.run(args, capture_output=True, check=True, timeout=timeout)
    # QuickJS reports thrown timer callbacks on stderr but exits successfully.
    if "--std" in args and result.stderr:
        raise subprocess.CalledProcessError(result.returncode, args, stderr=result.stderr)
    return result.stdout


def language_cases(tests, directory):
    # This fixture puts each top-level function's closing brace in column 1.
    # Preserve the fixture assertion and error helpers.
    source = (tests / "mquickjs/test_language.js").read_text()

    def function(name):
        match = re.search(rf"^function {name}\(.*?^}}", source, re.M | re.S)
        if not match:
            raise ValueError(f"Missing language fixture {name}")
        return match.group()

    for name in (
        "test_op1", "test_cvt", "test_eq", "test_inc_dec", "test_op2",
        "test_prototype", "test_arguments", "test_to_primitive",
    ):
        path = directory / f"{name}.js"
        helper = function("F") if name == "test_op2" else ""
        path.write_text(f"{function('throw_error')}\n{function('assert')}\n{helper}\n{function(name)}\n{name}();")
        yield path

    source = (tests / "mquickjs/test_builtin.js").read_text()
    for name in ("test_function", "test_enum", "test_array", "test_string", "test_string2", "test_math", "test_number", "test_json", "test_regexp"):
        path = directory / f"{name}.js"
        helpers = ("throw_error", "assert", "my_func" if name == "test_function" else "repeat", name)
        path.write_text("\n".join(function(fn) for fn in helpers) + f"\n{name}();")
        yield path

    # Run the full fixture with its own helpers and top-level assertions.
    yield tests / "mquickjs/test_loop.js"
    yield tests / "mquickjs/test_closure.js"


def upstream_case(directory, suite, name):
    # Exercise a complete test function from this QuickJS checkout.
    source = (ROOT / f"tests/test_{suite}.js").read_text()
    first = {"builtin": "test_function", "language": "test_op1", "intl": "test_dateTimeFormat"}
    helpers = source[:source.index(f"function {first[suite]}()")]
    dependencies = {
        "test_array": ("test_array_extension", "test_array_iterator"),
        "test_eval": ("test_eval2",),
        "test_using": ("assert_array_eq",),
        "test_await_using": ("assert_array_eq",),
        "test_json": ("get_string_pos", "check_error_pos", "assert_json_error"),
        "test_map": ("test_map1",),
        "test_line_column_numbers": ("get_string_pos", "check_error_pos", "eval_error"),
    }
    if name == "test_line_column_numbers":
        helpers += source[source.index("var poisoned_number ="):source.index("function test_line_column_numbers(")]
    for function in (*dependencies.get(name, ()), name):
        prefix = "async " if function == "test_await_using" else ""
        start = source.index(f"{prefix}function {function}(")
        end = source.index("\n}", start) + 2
        helpers += source[start:end] + "\n"
    path = directory / f"{name}.js"
    call = f"{name}();"
    if name == "test_await_using":
        call = f'{name}().then(() => print("disposed"), e => {{ throw e; }}); void 0;'
    path.write_text(helpers + call)
    return path


def cases():
    with tempfile.TemporaryDirectory() as tmp:
        for name in (
            "test_function", "test_enum", "test_array", "test_string", "test_math",
            "test_number", "test_eval", "test_typed_array", "test_date", "test_symbol",
            "test_weak_map", "test_weak_map_cycles", "test_weak_ref",
            "test_finalization_registry", "test_generator",
            "test_array_iterator", "test_regexp", "test_json", "test_map", "test_line_column_numbers",
        ):
            yield upstream_case(Path(tmp), "builtin", name)
        for name in (
            "test_template", "test_template_skip", "test_template_tostring_order",
            "test_function_length", "test_function_expr_name", "test_number_literals",
            "test_constructor", "test_class", "test_optional_chaining",
            "test_parse_arrow_function", "test_delete", "test_global_var_opt",
            "test_using", "test_await_using",
        ):
            yield upstream_case(Path(tmp), "language", name)
        for name in ("test_dateTimeFormat", "test_numberFormat", "test_listFormat", "test_collator", "test_relativeTimeFormat", "test_pluralRules", "test_locale", "test_segmenter", "test_displayNames", "test_durationFormat"):
            yield upstream_case(Path(tmp), "intl", name)
    for name in ("bigint", "builtin", "closure", "language", "loop"):
        yield ROOT / f"tests/test_{name}.js"
    yield ROOT / "tests/test_intl.js"
    yield ROOT / "examples/hello.js"
    yield ROOT / "examples/hello_module.js"
    yield from sorted((ROOT / "blood/tests/modules").glob("*.mjs"))
    yield from sorted((ROOT / "blood/tests").glob("*.js"))
    if len(sys.argv) == 2:
        tests = Path(sys.argv[1]) / "tests"
        scripts = sorted((tests / "integration").glob("*.js"))
        if not scripts:
            raise SystemExit(f"No integration scripts in {tests}")
        yield from scripts
        # Read the literal arguments only. Do not execute the shell harness.
        with tempfile.TemporaryDirectory() as tmp:
            yield from language_cases(tests, Path(tmp))
            for line in (tests / "test_basic_features.sh").read_text().splitlines():
                if line.startswith("test_code "):
                    _, label, source, _ = shlex.split(line)
                    path = Path(tmp) / (label.replace("/", "_") + ".js")
                    path.write_text(source)
                    yield path


def main():
    failed = 0
    count = 0
    for path in cases():
        count += 1
        source = json.dumps(path.read_text())
        try:
            # The upstream RegExp stress case nests 10,000 groups. QuickJS
            # needs a larger parser stack to serve as the reference for it.
            options = ["--stack-size", "6000000"] if path.name == "test_regexp.js" else []
            if path.suffix == ".mjs" or path.name == "hello_module.js":
                expected = run(QJS, "-m", path)
                actual = run(BLOODJS, "-m", path)
            elif path.name in {
                "test_dateTimeFormat.js", "test_numberFormat.js", "test_listFormat.js", "test_collator.js",
                "test_relativeTimeFormat.js", "intl_relative.js", "test_pluralRules.js", "intl_plural.js",
                "test_locale.js", "intl_locale.js", "test_segmenter.js", "intl_segmenter.js",
                "test_displayNames.js", "intl_display.js", "test_durationFormat.js", "intl_duration.js", "test_intl.js",
                "intl.js", "intl_number.js", "intl_collator.js",
            }:
                expected = run(QJS, "--experimental", path)
                actual = run(BLOODJS, path)
            elif path == ROOT / "tests/test_builtin.js":
                # The rope stress case alone runs four 100,000-iteration loops.
                expected = run(QJS, "--std", path)
                actual = run(BLOODJS, "--std", "--max-steps", "16000000", path, timeout=60)
            elif path.name in {
                "test_weak_map.js", "test_weak_map_cycles.js", "test_weak_ref.js",
                "test_finalization_registry.js", "weak.js", "timers.js",
            }:
                expected = run(QJS, "--std", path)
                actual = run(BLOODJS, "--std", path)
            elif path == ROOT / "tests/test_language.js":
                # Compare script execution without printing the final Promise.
                expected = run(QJS, path)
                actual = run(BLOODJS, path)
            else:
                expected = run(QJS, *options, "-e", f"print(eval({source}))")
                actual = run(BLOODJS, "-p", path)
            if actual != expected:
                failed += 1
                print(f"{path.name}: QuickJS {expected!r}, BloodJS {actual!r}")
        except subprocess.CalledProcessError as exc:
            failed += 1
            print(f"{path.name}: {exc.cmd[0]} failed: {exc.stderr.decode()}")
    print(f"{count - failed}/{count} scripts matched QuickJS")
    return int(failed != 0)


if __name__ == "__main__":
    sys.exit(main())
