import json
import subprocess
import unittest
from pathlib import Path

from fastapi.testclient import TestClient
from main import app

client = TestClient(app)
BASE = {
    "day": "2024-03-01",
    "status": "saved",
    "category": "bag",
    "kurus": 24999,
    "minutes": 61,
}


def request(rows, days=7):
    return client.post(
        "/v1/insights", json={"end": "2024-03-01", "days": days, "decisions": rows}
    )


class InsightTests(unittest.TestCase):
    def test_reasons_only_use_tagged_current_decisions(self):
        rows = [
            BASE,
            dict(BASE, reason="sale"),
            dict(BASE, reason="sale", status="bought"),
            dict(BASE, reason="need", day="2024-02-17"),
        ]
        self.assertEqual(
            request(rows).json()["reasons"], {"sale": {"saved": 1, "bought": 1}}
        )

    def test_reject_arbitrary_reason_text(self):
        self.assertEqual(request([dict(BASE, reason="private text")]).status_code, 422)

    def test_empty_report(self):
        report = request([]).json()
        self.assertEqual(len(report["buckets"]), 7)
        self.assertEqual(report["current"]["saved"], 0)
        self.assertEqual(report["categories"], {})

    def test_previous_period_and_boundaries(self):
        rows = [
            dict(BASE, day=day)
            for day in [
                "2024-02-16",
                "2024-02-17",
                "2024-02-23",
                "2024-02-24",
                "2024-02-29",
                "2024-03-01",
            ]
        ]
        data = request(rows).json()
        self.assertEqual(data["previous"]["saved"], 2)
        self.assertEqual(data["current"]["saved"], 3)
        self.assertEqual(data["categories"]["bag"], 74997)
        self.assertEqual(data["buckets"][-2]["minutes"], 61)

    def test_purchases_are_separate(self):
        data = request([BASE, dict(BASE, status="bought")]).json()
        self.assertEqual(
            data["current"],
            {
                "saved": 1,
                "bought": 1,
                "minutes": 61,
                "saved_kurus": 24999,
                "spent_kurus": 24999,
            },
        )

    def test_unexpected_fields_and_invalid_inputs(self):
        for patch in [
            {"note": "private"},
            {"status": "open"},
            {"kurus": 1.2},
            {"minutes": -8},
            {"kurus": True},
            {"category": "other"},
            {"day": "2024-03-02"},
            {"day": "2023-02-29"},
        ]:
            with self.subTest(patch=patch):
                self.assertEqual(request([dict(BASE, **patch)]).status_code, 422)
        self.assertEqual(request([], 8).status_code, 422)

    def test_limit(self):
        self.assertEqual(request([BASE] * 5001).status_code, 422)

    def test_large_history_not_truncated_to_500(self):
        self.assertEqual(request([BASE] * 501).json()["current"]["saved"], 501)

    def test_offline_js_and_python_return_identical_reports(self):
        # Exercise both implementations across a year boundary with fixed data.
        script = """
        const {example,queryFor,summarize}=require('./src/insights')
        const now=new Date(2025,0,3,10)
        console.log(JSON.stringify([7,30,90].map(days=>{
           const input=queryFor(example(now),days,now)
           return {input,expected:summarize(input)}
        })))
        """
        cases = json.loads(
            subprocess.check_output(
                ["node", "--import", "tsx", "-e", script],
                cwd=Path(__file__).resolve().parents[1],
            )
        )
        for case in cases:
            with self.subTest(days=case["input"]["days"]):
                response = client.post("/v1/insights", json=case["input"])
                self.assertEqual(response.json(), case["expected"])

    def test_health(self):
        self.assertEqual(client.get("/health").json()["status"], "ok")
