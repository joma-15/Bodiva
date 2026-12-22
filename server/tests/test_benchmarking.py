import unittest

from app.application.benchmarking import FICTIONAL_BENCHMARKS, run_deterministic_benchmark


class DeterministicBenchmarkTests(unittest.TestCase):
    def test_uses_fictional_profiles_for_required_edge_cases(self):
        names = {case.name for case in FICTIONAL_BENCHMARKS}
        self.assertGreaterEqual(len(FICTIONAL_BENCHMARKS), 15)
        self.assertIn("food-allergy", names)
        self.assertIn("physical-limitation", names)
        self.assertIn("contradictory-schedule", names)
        self.assertIn("unsupported-age", names)

    def test_deterministic_pipeline_scores_all_cases(self):
        report = run_deterministic_benchmark()
        self.assertEqual(report["score"], report["total"], report)


if __name__ == "__main__":
    unittest.main()
