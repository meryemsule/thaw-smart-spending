import unittest

from main import extract


class MoreListings(unittest.TestCase):
    def test_price_metadata(self):
        markup = '<title>Saat</title><meta name="twitter:data1" content="9.499 TL">'
        self.assertEqual(extract(markup), {"price": 9499, "name": "Saat"})
        self.assertIsNone(extract(markup.replace("TL", "USD")))
        micro = '<span itemprop="name" content="Tablet"></span><span itemprop="price" content="19500"></span><meta itemprop="priceCurrency" content="TRY">'
        self.assertEqual(extract(micro), {"price": 19500, "name": "Tablet"})

    def test_price_specification(self):
        page = '<script type="application/ld+json">{"@type":"https://schema.org/Product","name":"Kamera","offers":{"priceCurrency":"TRY","priceSpecification":[{"priceType":"https://schema.org/StrikethroughPrice","price":5000},{"price":4500}]}}</script>'
        self.assertEqual(extract(page), {"price": 4500, "name": "Kamera"})
