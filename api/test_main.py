import unittest

from fastapi.testclient import TestClient
from main import app, extract

client = TestClient(app)


class Tests(unittest.TestCase):
    def test_product(self):
        html = '<script type="application/ld+json">{"@type":"Product","name":"Kulaklık","offers":{"price":"30000","priceCurrency":"TRY"}}</script>'
        self.assertEqual(extract(html), {"name": "Kulaklık", "price": 30000})
        self.assertIsNone(extract(html.replace("TRY", "USD")))

    def test_stores(self):
        for url in [
            "https://localhost/test",
            "http://www.apple.com/tr",
            "https://unknown.example/a",
        ]:
            self.assertEqual(
                client.post("/product", json={"url": url}).status_code, 422
            )

    def test_percent(self):
        self.assertEqual(
            client.post(
                "/analysis", json={"choices": ["saved", "saved", "bought"]}
            ).json()["percent"],
            66.7,
        )
        self.assertEqual(
            client.post("/analysis", json={"choices": []}).status_code, 422
        )
