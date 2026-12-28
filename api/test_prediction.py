import unittest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)
item = dict(
    reason="sale", category="bag", hour=16, price_band=9, income_band=2, work_band=3
)


def run(rows):
    return client.post("/v1/prediction", json={"item": item, "history": rows})


class PredictionTests(unittest.TestCase):
    def test_history(self):
        for rows in [[], [dict(item, saved=True)] * 80]:
            result = run(rows).json()
            self.assertEqual(result["status"], "need_history")
            self.assertIsNone(result["probability"])

    def test_validation(self):
        for patch in [
            {"note": "private"},
            {"hour": 24},
            {"price_band": -1},
            {"saved": 1},
        ]:
            self.assertEqual(
                run([dict({**item, "saved": False}, **patch)]).status_code, 422
            )
        self.assertEqual(run([dict(item, saved=False)] * 301).status_code, 422)

    def test_weak_model_abstains(self):
        result = run([dict(item, saved=bool(i % 2)) for i in range(80)]).json()
        self.assertEqual(result["status"], "unreliable")
        self.assertIsNone(result["probability"])

    def test_recent_reversal(self):
        rows = [
            dict(
                item, reason="need" if i % 2 else "sale", saved=(i % 2 == 0) == (i < 60)
            )
            for i in range(80)
        ]
        self.assertEqual(run(rows).json()["status"], "unreliable")

    def test_predictable_synthetic_data(self):
        rows = [
            dict(item, reason="need" if i % 2 else "sale", saved=i % 2 == 0)
            for i in range(80)
        ]
        result = run(rows).json()
        self.assertEqual(result["status"], "ready")
        self.assertEqual(result["validation_size"], 20)
        self.assertGreater(result["probability"], 0.7)
        self.assertEqual(len(result["comparison"]), 2)
        self.assertEqual(
            result["selected"],
            min(result["comparison"], key=lambda v: v["brier"])["name"],
        )
        for entry in result["comparison"]:
            self.assertEqual(entry["matrix"], [[10, 0], [0, 10]])
        self.assertEqual(result["influences"][0]["feature"], "reason")
        self.assertGreater(result["influences"][0]["points"], 0)
