import unittest
from unittest.mock import patch
import httpx
from fastapi.testclient import TestClient
from main import app, extract


class QuickProduct(unittest.TestCase):
    def test_localized_and_nested(self):
        html = '<script type="application/ld+json; charset=utf-8">{"@graph":[{"@type":["Product"],"name":"Spor Ayakkabı","offers":{"priceSpecification":{"price":"1.299,90 TL","priceCurrency":"TRY"}}}]}</script>'
        self.assertEqual(extract(html), {"name": "Spor Ayakkabı", "price": 1299.9})
        self.assertIsNone(extract(html.replace("TRY", "USD")))

    def test_short(self):
        for target, code in [
            ("https://www.trendyol.com/ayakkabi-p-10?tracking=x", 200),
            ("https://example.org/offer", 422),
            ("https://www.apple.com/offer", 422),
        ]:
            seen = []

            def reply(req):
                seen.append(str(req.url))
                if len(seen) == 1:
                    return httpx.Response(302, headers={"location": target})
                return httpx.Response(
                    200,
                    headers={"content-type": "text/html"},
                    text='<meta property="og:title" content="Spor Ayakkabı"><meta itemprop="price" content="1.299,90"><meta itemprop="priceCurrency" content="TRY">',
                )

            session = httpx.AsyncClient(transport=httpx.MockTransport(reply))
            with patch("main.httpx.AsyncClient", return_value=session):
                res = TestClient(app).post(
                    "/product", json={"url": "https://ty.gl/abc"}
                )
            self.assertEqual(res.status_code, code)
            if code == 200:
                self.assertEqual(seen[-1], "https://www.trendyol.com/ayakkabi-p-10")
                self.assertEqual(res.json()["price"], 1299.9)
            else:
                self.assertEqual(len(seen), 1)
