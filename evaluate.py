"""Summarize the saved counts, or recompute them from held-out predictions."""

import argparse
import csv
import gzip
from collections import defaultdict
from itertools import combinations
from pathlib import Path
from statistics import mean


def metrics(low, high):
    gap = high - low
    if gap == 0:
        return
    yield "all_unequal"
    if gap > 1 + 1e-9:
        yield "over_1"
    if abs(gap - 0.75) < 1e-9:
        yield "exactly_0.75"
    if 3.25 <= low <= 4 and high >= 4.25:
        yield "favorite_vs_good"


def evaluate(rows):
    folds = defaultdict(list)
    for row in rows:
        if row["model"] not in ("reference", "direct_foldin"):
            continue
        key = row["split"], int(row["repeat"]), row["model"], row["fold"]
        folds[key].append((float(row["actual"]), float(row["score"])))

    counts = defaultdict(lambda: [0.0, 0])
    for (split, repeat, model, fold), books in folds.items():
        # Only compare books scored by the same fitted model.
        for (low, first), (high, second) in combinations(sorted(books), 2):
            credit = 0.5 if abs(second - first) <= 1e-12 else int(second > first)
            for metric in metrics(low, high):
                total = counts[split, repeat, model, metric]
                total[0] += credit
                total[1] += 1

    for (split, repeat, model, metric), (credit, n) in sorted(counts.items()):
        yield dict(split=split, repeat=repeat, model=model, metric=metric,
                   credit=credit, n_pairs=n)


def summarize(rows):
    # Give each repeat equal weight, even when pair counts differ.
    rates = defaultdict(list)
    for row in rows:
        key = row["split"], row["metric"], row["model"]
        rates[key].append(100 * float(row["credit"]) / int(row["n_pairs"]))
    return {key: mean(values) for key, values in rates.items()}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("predictions", nargs="?", help="CSV or CSV.gz with repeat, split, fold, model, actual, score")
    parser.add_argument("--save", help="Write recomputed counts to this CSV")
    args = parser.parse_args()
    if args.predictions:
        reader = gzip.open if args.predictions.endswith(".gz") else open
        with reader(args.predictions, "rt", encoding="utf-8", newline="") as file:
            rows = list(evaluate(csv.DictReader(file)))
        if not rows:
            parser.error("No comparable pairs found.")
        if args.save:
            with open(args.save, "w", encoding="utf-8", newline="") as file:
                writer = csv.DictWriter(file, fieldnames=rows[0].keys(), lineterminator="\n")
                writer.writeheader()
                writer.writerows(rows)
    else:
        if args.save:
            parser.error("--save requires a predictions file.")
        with (Path(__file__).parent / "docs" / "metrics_by_repeat.csv").open(encoding="utf-8", newline="") as file:
            rows = list(csv.DictReader(file))

    for (split, metric, model), accuracy in sorted(summarize(rows).items()):
        print(f"{split:9} {metric:17} {model:14} {accuracy:6.2f}%")
