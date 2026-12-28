"""Store responses are simulated, so tests never contact a retailer."""

import unittest
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient
from main import app, extract

CLIENT = TestClient(app)
URL = "https://www.trendyol.com/product?tracking_id=private"
HTML = '<meta property="og:title" content="Kalem"><meta property="product:price:amount" content="42,50"><meta property="product:price:currency" content="TRY">'


class ProductTests(unittest.TestCase):
    def simulate(self, response):
        requests = []

        def handle(req):
            requests.append(str(req.url))
            if isinstance(response, Exception):
                raise response
            return response

        transport = httpx.MockTransport(handle)
        session = httpx.AsyncClient(transport=transport, follow_redirects=False)
        with patch("main.httpx.AsyncClient", return_value=session):
            res = CLIENT.post("/product", json={"url": URL})
        self.assertEqual(requests, [URL.split("?")[0]])
        return res

    def test_open_graph_price_and_query_removal(self):
        page = httpx.Response(200, text=HTML, headers={"Content-Type": "text/html"})
        self.assertEqual(self.simulate(page).json(), {"name": "Kalem", "price": 42.5})

    def test_unavailable_store(self):
        for case in [
            httpx.ReadTimeout("fixture"),
            httpx.Response(302, headers={"location": "https://www.apple.com/tr"}),
            httpx.Response(
                200, text=HTML, headers={"Content-Type": "application/json"}
            ),
            httpx.Response(
                200, text=HTML + " " * 2500001, headers={"Content-Type": "text/html"}
            ),
        ]:
            with self.subTest(case=case):
                self.assertEqual(self.simulate(case).status_code, 422)

    def test_malformed_json_falls_back_to_meta(self):
        markup = '<script type="application/ld+json">{bad json}</script>'
        self.assertEqual(extract(markup + HTML)["price"], 42.5)

    def test_invalid_price(self):
        for value in ("-9", "0", "NaN", "Infinity", "ücretsiz"):
            self.assertIsNone(extract(HTML.replace("42,50", value)))
