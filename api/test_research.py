import unittest
from synthetic import generate
from prediction import predict, MODEL_VERSION


class Research(unittest.TestCase):
    def test_repeatable_generator_and_scores(self):
        data = generate()
        self.assertEqual(data, generate())
        r = predict(data)
        self.assertEqual(r.version, MODEL_VERSION)
        self.assertEqual(len(r.comparison), 2)
        for m in r.comparison:
            self.assertEqual(sum(map(sum, m.matrix)), r.validation_size)
            self.assertEqual(m.accuracy, m.correct / r.validation_size)
            self.assertGreater(m.importance["reason"], 0)
            self.assertEqual(len(m.importance), 6)
            self.assertTrue(0 <= m.f1 <= 1)
