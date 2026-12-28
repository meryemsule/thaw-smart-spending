"""Generate an entirely synthetic, chronological THAW request."""

import argparse
import json
import random
from prediction import Request


def generate(count=200, seed=42):
    if not 1 <= count <= 300:
        raise ValueError("Use 1–300 rows")
    rng = random.Random(seed)
    history = []
    for _ in range(count):
        reason = rng.choice(["sale", "like", "need", "bored", "mood", "reward"])
        hour = rng.randrange(24)
        price = rng.randrange(5, 15)
        item = dict(
            category=rng.choice(["head", "shoe", "bag", "box"]),
            reason=reason,
            hour=hour,
            price_band=price,
            income_band=min(20, 2**price // 500),
            work_band=max(0, price - 8),
        )
        chance = (
            0.14
            + 0.51 * (reason in ("bored", "sale", "mood"))
            + 0.12 * (hour > 19)
            + 0.09 * (price >= 11)
        )
        history.append(dict(item, saved=rng.random() < chance))
    return Request.model_validate(
        {"item": dict(item, reason="sale", hour=20), "history": history}
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, default=200)
    parser.add_argument("--seed", type=int, default=42)
    opts = parser.parse_args()
    print(json.dumps(generate(opts.count, opts.seed).model_dump(), indent=2))
