"""Compare BloodJS with the local QuickJS build, optionally using Muon JS fixtures."""
import json
from pathlib import Path
import shlex
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
BLOODJS = ROOT / "blood/bloodjs"
QJS = ROOT / "qjs"


def run(*args):
    return subprocess.run(args, capture_output=True, check=True, timeout=15).stdout


def cases():
    yield ROOT / "examples/hello.js"
    yield from sorted((ROOT / "blood/tests").glob("*.js"))
    if len(sys.argv) == 2:
        tests = Path(sys.argv[1]) / "tests"
        scripts = sorted((tests / "integration").glob("*.js"))
        if not scripts:
            raise SystemExit(f"No integration scripts in {tests}")
        yield from scripts
        # Read the literal arguments only. Do not execute the shell harness.
        with tempfile.TemporaryDirectory() as tmp:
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
            expected = run(QJS, "-e", f"print(eval({source}))")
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
