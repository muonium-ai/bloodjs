"""Run official Test262 files in fresh BloodJS or QuickJS test hosts."""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
import hashlib
from itertools import islice
import json
import os
from pathlib import Path
import re
import subprocess
import time

import yaml

HERE = Path(__file__).resolve().parent
QUICKJS = HERE.parent / ".obj" / "qjs-test262"
STATUSES = ("pass", "fail", "skip", "timeout", "crash")
HEADER = re.compile(r"/\*---(.*?)---\*/", re.S)
HOOKS = re.compile(r"\$262\.(\w+)")
ERROR = re.compile(r"^Test262ErrorPhase (\w+) (\w+)", re.M)


@dataclass(frozen=True)
class Case:
    path: str
    mode: str
    phase: str
    error: str
    asynchronous: bool
    harness: tuple
    skip: str
    features: tuple


def cases(root, directory):
    paths = [directory] if directory.is_file() else sorted(directory.rglob("*.js"))
    for path in paths:
        if path.name.endswith("_FIXTURE.js"):
            continue
        text = path.read_text(encoding="utf-8")
        header = HEADER.search(text)
        if not header:
            raise ValueError(f"Missing Test262 metadata in {path}")
        meta = yaml.load(header[1], Loader=getattr(yaml, "CSafeLoader", yaml.SafeLoader))
        flags = set(meta.get("flags", []))
        features = tuple(meta.get("features", []))
        negative = meta.get("negative", {})
        phase = negative.get("phase", "positive")
        error = negative.get("type", "")
        if phase not in ("parse", "resolution", "runtime", "positive") or (negative and not error):
            raise ValueError(f"Invalid negative metadata in {path}")
        modes = ("default", "strict")
        if "module" in flags:
            modes = ("module",)
        elif "raw" in flags:
            modes = ("raw",)
        elif "onlyStrict" in flags:
            modes = ("strict",)
        elif "noStrict" in flags:
            modes = ("default",)
        includes = meta.get("includes", [])
        hooks = set(HOOKS.findall(text))
        if "atomicsHelper.js" in includes:
            hooks.add("agent")
        if "detachArrayBuffer.js" in includes:
            hooks.add("detachArrayBuffer")
        skip = ""
        harness = []
        if "raw" not in flags and phase != "parse":
            if "detachArrayBuffer" in hooks:
                harness.append(HERE / "test262_detach.js")
            names = ["sta.js", "assert.js"]
            if "async" in flags:
                names.append("doneprintHandle.js")
            for name in names + includes:
                source = (root / "harness" / name).resolve()
                if not source.is_relative_to(root / "harness") or not source.is_file():
                    raise ValueError(f"Invalid harness include {name} in {path}")
                harness.append(source)
        unsupported = hooks - {"detachArrayBuffer"}
        if phase != "parse":
            if unsupported:
                skip = "host: " + ", ".join(sorted(unsupported))
            elif flags & {"CanBlockIsTrue", "CanBlockIsFalse"}:
                skip = "host: CanBlock"
        for mode in modes:
            yield Case(path.relative_to(root / "test").as_posix(), mode, phase, error,
                       "async" in flags, tuple(harness), skip, features)


def classify(case, result):
    err = result.stderr.decode(errors="replace")
    out = result.stdout.decode(errors="replace").splitlines()
    if result.returncode < 0:
        return "crash", f"signal {-result.returncode}: {err[:300]}"
    failure = next((s for s in out if s.startswith("Test262:AsyncTestFailure:")), "")
    if failure:
        return "fail", failure[:500]
    if case.error:
        match = ERROR.search(err)
        if result.returncode and match and match.groups() == (case.phase, case.error):
            return "pass", ""
        return "fail", f"Expected {case.phase} {case.error}, got {err[:400] or 'no matching error'}"
    if result.returncode or err:
        return "fail", err[:500] or f"exit {result.returncode}"
    if case.asynchronous and out.count("Test262:AsyncTestComplete") != 1:
        return "fail", "Expected exactly one async completion"
    return "pass", ""


def execute(case, root, engine, timeout):
    status, detail = "skip", case.skip
    if not case.skip:
        cmd = [engine, "--test262", case.mode, case.phase, root / "test" / case.path, *case.harness]
        try:
            result = subprocess.run(cmd, capture_output=True, timeout=timeout, stdin=subprocess.DEVNULL)
            status, detail = classify(case, result)
        except subprocess.TimeoutExpired:
            status, detail = "timeout", f"{timeout}s"
    return dict(path=case.path, mode=case.mode, phase=case.phase, asyncTest=case.asynchronous,
                features=case.features, status=status, detail=detail)


def verify_checkout(root, directory):
    """Avoid reporting a sparse subset as the entire pinned suite."""
    paths = ["harness", directory.relative_to(root).as_posix()]
    def git(*args):
        return subprocess.check_output(["git", "-C", root, *args])

    revision = git("rev-parse", "HEAD").decode().strip()
    tracked = git("ls-tree", "-rz", "--name-only", revision, "--", *paths)
    missing = [p for p in os.fsdecode(tracked).split("\0") if p and not (root / p).is_file()]
    if missing:
        raise ValueError(f"Checkout missing {len(missing)} tracked files including {missing[0]}. "
                         "Expand the sparse checkout or select a narrower scope.")
    if git("status", "--porcelain", "--untracked-files=all", "--", *paths):
        raise ValueError("The selected tests or harness differ from the suite revision")
    return revision


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("suite", type=Path, help="Test262 Git checkout")
    parser.add_argument("directory", nargs="?", default=".", help="file or directory under test/")
    parser.add_argument("--engine", type=Path, default=HERE / "bloodjs", help="BloodJS or qjs-test262 host")
    parser.add_argument("--jobs", type=int, default=min(6, os.cpu_count() or 1))
    parser.add_argument("--timeout", type=float, default=5)
    parser.add_argument("--report", type=Path, help="write per-scenario JSON results")
    args = parser.parse_args()
    root = args.suite.resolve()
    directory = (root / "test" / args.directory).resolve()
    engine = args.engine.resolve()
    if engine.name == "qjs":
        print("Using the QuickJS test host built from this repository")
        engine = QUICKJS
    if not engine.is_file():
        parser.error(f"Missing host {engine}. Run make blood-test262-hosts")
    if not directory.is_relative_to(root / "test") or not directory.exists():
        parser.error("Expected a file or directory under test/")
    if args.jobs < 1 or args.timeout <= 0:
        parser.error("jobs and timeout must be positive")
    try:
        revision = verify_checkout(root, directory)
    except (ValueError, subprocess.CalledProcessError) as error:
        parser.error(str(error))
    digest = hashlib.sha256(engine.read_bytes()).hexdigest()
    start = time.monotonic()
    rows = []
    counts = Counter()

    def run(case):
        return execute(case, root, engine, args.timeout)

    # Bound queued work even on Python versions where Executor.map is eager.
    pending = cases(root, directory)
    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        while batch := list(islice(pending, 1000)):
            for row in pool.map(run, batch):
                rows.append(row)
                counts[row["status"]] += 1
            if len(rows) % 5000 == 0:
                print(engine.name, len(rows), dict(counts), round(time.monotonic()-start), "seconds", flush=True)
    if not rows:
        parser.error(f"No tests in {directory}")
    print(engine.name, revision, args.directory, len({row["path"] for row in rows}), "files")
    for mode in ("default", "strict", "module", "raw", "total"):
        tally = Counter(row["status"] for row in rows if mode == "total" or row["mode"] == mode)
        print(mode, *(f"{key}={tally[key]}" for key in STATUSES))
    if digest != hashlib.sha256(engine.read_bytes()).hexdigest():
        parser.error("Engine changed during this run")
    if args.report:
        args.report.write_text(json.dumps(dict(revision=revision, engine=str(engine),
            sha256=digest, timeout=args.timeout,
            jobs=args.jobs, directory=args.directory, runs=rows)) + "\n")
    return int(any(counts[key] for key in ("fail", "timeout", "crash")))


if __name__ == "__main__":
    raise SystemExit(main())
