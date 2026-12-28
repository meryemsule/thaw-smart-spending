import unittest
from main import extract


class Images(unittest.TestCase):
    def test_image(self):
        page = '<meta property="og:title" content="Kupa"><meta property="og:image" content="https://images.hepsiburada.net/p.jpg"><meta name="twitter:data1" content="99 TL">'
        self.assertEqual(extract(page)["image"], "https://images.hepsiburada.net/p.jpg")
        self.assertNotIn(
            "image",
            extract(page.replace("images.hepsiburada.net", "elsewhere.invalid")),
        )
