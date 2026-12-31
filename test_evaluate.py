import unittest

from evaluate import evaluate, summarize


class RankingTest(unittest.TestCase):
    def test_only_unequal_ratings_in_the_same_fold_count(self):
        books = [(1, 3.5, 2), (1, 4.25, 2), (1, 4.25, 1), (2, 2, 4), (2, 4, 5)]
        rows = [dict(split="current", repeat=1, model="reference", fold=fold,
                     actual=rating, score=score) for fold, rating, score in books]
        counts = {r["metric"]: (r["credit"], r["n_pairs"]) for r in evaluate(rows)}
        self.assertEqual(counts, {
            "all_unequal": (1.5, 3),
            "exactly_0.75": (0.5, 2),
            "favorite_vs_good": (0.5, 2),
            "over_1": (1, 1),
        })

    def test_repeats_have_equal_weight(self):
        common = dict(split="authors", metric="all_unequal", model="direct_foldin")
        rows = [dict(common, repeat=1, credit=1, n_pairs=1),
                dict(common, repeat=2, credit=0, n_pairs=3)]
        self.assertEqual(summarize(rows)[("authors", "all_unequal", "direct_foldin")], 50)


if __name__ == "__main__":
    unittest.main()
