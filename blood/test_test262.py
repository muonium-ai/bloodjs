"""Infrastructure checks. Build both test hosts before running."""
from dataclasses import replace
from pathlib import Path
from subprocess import CompletedProcess, run
from tempfile import TemporaryDirectory
import unittest

from test262_compare import compare
from test262_runner import HERE, QUICKJS, cases, classify, execute, verify_checkout


class RunnerTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.test = self.root / "test"
        self.test.mkdir()
        harness = self.root / "harness"
        harness.mkdir()
        (harness / "sta.js").write_text("var harnessLoaded = true;")
        (harness / "assert.js").write_text("function assert(x){if (!x) throw Error('assertion')}")
        (harness / "doneprintHandle.js").write_text(
            "function $DONE(){print('Test262:AsyncTestComplete')}")
        (harness / "inc.js").write_text("function sloppy(){ return this; }")

    def fixture(self, meta, body):
        path = self.test / "case.js"
        path.write_text("/*---\ndescription: check host\n" + meta + "\n---*/\n" + body)
        return list(cases(self.root, self.test))

    def check(self, meta, body, status="pass"):
        for case in self.fixture(meta, body):
            for host in [HERE / "bloodjs", QUICKJS]:
                with self.subTest(host=host.name, mode=case.mode, source=body):
                    row = execute(case, self.root, host, 5)
                    self.assertEqual(row["status"], status, row)

    def test_partial_checkout(self):
        self.fixture("", "42;")
        def git(*args):
            run(["git", "-C", self.root, *args], check=True, capture_output=True)
        git("init")
        git("add", "test", "harness")
        git("-c", "user.name=Test", "-c", "user.email=test@example.invalid",
            "-c", "commit.gpgsign=false", "commit", "-m", "fixture")
        self.assertTrue(verify_checkout(self.root, self.test))
        (self.test / "case.js").unlink()
        with self.assertRaisesRegex(ValueError, "missing"):
            verify_checkout(self.root, self.test)

    def test_modes(self):
        self.assertEqual([x.mode for x in self.fixture("", "")], ["default", "strict"])
        for flag, mode in [("noStrict", "default"), ("onlyStrict", "strict"),
                           ("raw", "raw"), ("module", "module")]:
            self.assertEqual([x.mode for x in self.fixture(f"flags: [{flag}]", "")], [mode])
        self.check("flags: [raw]", "if(typeof harnessLoaded !== 'undefined')throw 1;")
        self.check("flags: [onlyStrict]\nincludes: [inc.js]",
                   "assert(sloppy() === globalThis); assert((function(){return this})() === undefined);")

    def test_negative_phase_and_type(self):
        syntax = "negative: {phase: parse, type: SyntaxError}"
        self.check(syntax, "let x = ;")
        self.check(syntax, "throw new SyntaxError();", "fail")
        runtime = "negative: {phase: runtime, type: TypeError}"
        self.check(runtime, "throw new TypeError();")
        self.check(runtime, "throw new RangeError();", "fail")
        self.check(runtime, "42;", "fail")
        self.check(runtime.replace("TypeError", "SyntaxError"), "let = ;", "fail")
        (self.root / "harness/inc.js").write_text("throw new TypeError()")
        self.check(runtime + "\nincludes: [inc.js]", "42;", "fail")

    def test_modules(self):
        (self.test / "dep_FIXTURE.js").write_text("export const n = 42;")
        meta = "flags: [module]"
        self.check(meta, "import {n} from './dep_FIXTURE.js'; assert(n === 42);")
        self.check(meta + "\nnegative: {phase: resolution, type: SyntaxError}",
                   "import {missing} from './dep_FIXTURE.js';")
        self.check(meta + "\nnegative: {phase: resolution, type: SyntaxError}",
                   "throw new SyntaxError();", "fail")
        self.check(meta + "\nnegative: {phase: runtime, type: SyntaxError}",
                   "import {missing} from './dep_FIXTURE.js';", "fail")
        self.check(meta + "\nnegative: {phase: runtime, type: TypeError}", "throw new TypeError();")

    def test_async(self):
        self.check("flags: [async]", "Promise.resolve().then(function(){$DONE()});")
        self.check("flags: [async]", "42;", "fail")
        self.check("flags: [async]", "$DONE(); $DONE();", "fail")
        self.check("flags: [async]", "print('Test262:AsyncTestFailure:Error'); $DONE();", "fail")

    def test_host_requirements(self):
        self.check("", "$262.createRealm();", "skip")
        self.check("", "var b = new ArrayBuffer(2); $262.detachArrayBuffer(b); assert(b.byteLength === 0);")
        self.check("flags: [CanBlockIsTrue]", "", "skip")
        self.assertEqual(list(cases(self.root, self.test / "dep_FIXTURE.js")), [])

    def test_signal_cannot_satisfy_negative(self):
        case = replace(self.fixture("", "")[0], phase="runtime", error="TypeError")
        result = CompletedProcess([], -9, b"", b"Test262ErrorPhase runtime TypeError")
        self.assertEqual(classify(case, result)[0], "crash")

    def test_comparison_requires_matching_inputs(self):
        report = dict(revision="a", timeout=5, runs=[dict(path="a/b.js", mode="default",
                      phase="positive", asyncTest=False, status="pass", detail="")])
        for overrides in [dict(revision="b"), dict(timeout=2), dict(runs=[]),
                          dict(runs=report["runs"] * 2)]:
            with self.assertRaises(ValueError):
                compare(report, dict(report, **overrides))
        self.assertEqual(compare(report, report)[0]["Total"]["both"], 1)


if __name__ == "__main__":
    unittest.main()
