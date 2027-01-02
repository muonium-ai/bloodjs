"""Compare two Test262 JSON reports, matching each test path and execution mode."""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path


def index(report):
    rows = {(r["path"], r["mode"]): r for r in report["runs"]}
    if not rows or len(rows) != len(report["runs"]):
        raise ValueError("Empty or duplicate scenarios")
    return rows


def compare(current, reference):
    for field in ("revision", "timeout"):
        if current[field] != reference[field]:
            raise ValueError(f"Different {field} values")
    left, right = index(current), index(reference)
    if left.keys() != right.keys():
        raise ValueError("Different sets of scenarios")
    groups = defaultdict(Counter)
    gaps = Counter()
    skips = Counter()
    failures = Counter()
    for key, result in left.items():
        other = right[key]
        a, b = result["status"], other["status"]
        if (a == "skip") != (b == "skip"):
            raise ValueError(f"Different skip policy at {key}")
        path, mode = key
        parts = path.split("/")
        labels = ["Total", parts[0], mode, result["phase"]]
        if result["asyncTest"]:
            labels.append("async")
        for label in labels:
            stats = groups[label]
            stats["scenarios"] += 1
            stats["current_" + a] += 1
            stats["reference_" + b] += 1
            if a == b == "pass":
                stats["both"] += 1
            elif b == "pass":
                stats["reference_only"] += 1
            elif a == "pass":
                stats["current_only"] += 1
        if a == "skip":
            skips[result["detail"]] += 1
        elif b == "pass" and a != "pass":
            gaps["/".join(parts[:min(2, len(parts)-1)])] += 1
            failures[result["detail"].splitlines()[0][:100] if result["detail"] else a] += 1
    return groups, gaps, skips, failures


def render(current, reference):
    groups, gaps, skips, failures = compare(current, reference)
    lines = [f'Suite `{current["revision"]}`, {len({r["path"] for r in current["runs"]}):,} files.',
             "", "| Group | Scenarios | Skips | Current pass | Reference pass | Both pass | Current only | Reference only |",
             "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |"]
    order = ["Total", "annexB", "built-ins", "harness", "intl402", "language", "staging",
             "default", "strict", "module", "raw", "positive", "parse", "resolution", "runtime", "async"]
    for key in order + sorted(set(groups) - set(order)):
        if key not in groups:
            continue
        group = groups[key]
        fields = ("scenarios", "current_skip", "current_pass", "reference_pass", "both",
                  "current_only", "reference_only")
        lines.append(f"| {key} | " + " | ".join(f"{group[k]:,}" for k in fields) + " |")
    for prefix in ("current", "reference"):
        total = groups["Total"]
        lines.append("\n" + prefix.title() + " " + ", ".join(
            f"{total[prefix+'_'+field]:,} {field}" for field in ("pass", "fail", "timeout", "crash", "skip")))
    for title, counts in (("Most reference-only passes by directory", gaps),
                          ("Skipped scenarios", skips), ("Frequent reference-only diagnostics", failures)):
        if not counts:
            continue
        lines.extend(["", "### " + title, ""])
        lines.extend(f"- {n:,} `{label}`" for label, n in counts.most_common(15))
    return "\n".join(lines)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("current", type=Path)
    parser.add_argument("reference", type=Path)
    args = parser.parse_args()
    print(render(json.loads(args.current.read_text()), json.loads(args.reference.read_text())))
