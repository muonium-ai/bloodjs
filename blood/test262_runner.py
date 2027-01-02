"""Run a selected directory of synchronous Test262 scripts against a local engine."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
import subprocess
import tempfile

import yaml

HERE = Path(__file__).resolve().parent


def cases(root, directory):
    for path in sorted(directory.rglob("*.js")):
        if path.name.endswith("_FIXTURE.js"):
            continue
        text = path.read_text(encoding="utf-8")
        header = re.search(r"/\*---(.*?)---\*/", text, re.S)
        if not header:
            raise ValueError(f"Missing Test262 metadata in {path}")
        meta = yaml.safe_load(header[1])
        flags = set(meta.get("flags", []))
        skip = ""
        if "negative" in meta:
            skip = "negative test"
        elif flags & {"async", "module", "raw", "CanBlockIsTrue"}:
            skip = "unsupported execution mode"
        elif "cross-realm" in meta.get("features", []) or "$262." in text:
            skip = "host hooks"
        modes = ["strict"] if "onlyStrict" in flags else ["default"] if "noStrict" in flags else ["default", "strict"]
        includes = ["sta.js", "assert.js", *meta.get("includes", [])]
        harness = "" if skip else "\n".join((root / "harness" / f).read_text(encoding="utf-8") for f in includes)
        for mode in modes:
            prefix = '"use strict";\n' if mode == "strict" else ""
            yield path.relative_to(root / "test").as_posix(), mode, skip, prefix + harness + "\n" + text


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("suite", type=Path, help="Test262 checkout")
    parser.add_argument("directory", nargs="?", default="built-ins/Set", help="relative to test/")
    parser.add_argument("--engine", type=Path, default=HERE / "bloodjs")
    parser.add_argument("--timeout", type=float, default=5)
    parser.add_argument("--report", type=Path, help="write per-run results as JSON")
    args = parser.parse_args()
    root = args.suite.resolve()
    directory = root / "test" / args.directory
    engine = args.engine.resolve()
    revision = subprocess.check_output(["git", "-C", root, "rev-parse", "HEAD"], text=True).strip()
    rows = []
    with tempfile.TemporaryDirectory() as work:
        script = Path(work) / "case.js"
        for path, mode, skip, source in cases(root, directory):
            status, detail = "skip", skip
            if not skip:
                script.write_text(source, encoding="utf-8")
                try:
                    result = subprocess.run([engine, script], capture_output=True, timeout=args.timeout)
                    status = "pass" if result.returncode == 0 and not result.stderr else "fail"
                    if status == "fail":
                        detail = (result.stderr or result.stdout).decode(errors="replace")[:600] or f"exit {result.returncode}"
                except subprocess.TimeoutExpired:
                    status, detail = "timeout", f"{args.timeout}s"
            rows.append(dict(path=path, mode=mode, status=status, detail=detail))
    if not rows:
        parser.error(f"No tests in {directory}")
    print(engine.name, revision, args.directory, len({row["path"] for row in rows}), "files")
    for mode in ("default", "strict"):
        counts = Counter(row["status"] for row in rows if row["mode"] == mode)
        print(mode, *(f"{key}={counts[key]}" for key in ("pass", "fail", "skip", "timeout")))
    if args.report:
        args.report.write_text(json.dumps(dict(revision=revision, engine=str(engine), timeout=args.timeout,
                                               runs=rows), indent=2) + "\n")
    return int(any(row["status"] in ("fail", "timeout") for row in rows))


if __name__ == "__main__":
    raise SystemExit(main())
