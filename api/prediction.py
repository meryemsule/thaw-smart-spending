"""Per-request, chronological evaluation. Input rows are oldest first."""

from typing import Literal
from random import Random
from math import cos, sin, pi
from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict, Field
from insights import Category, Reason

router = APIRouter(prefix="/v1", tags=["Prediction"])


class Item(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    category: Category
    reason: Reason | None
    hour: int = Field(ge=0, le=23)
    price_band: int = Field(ge=0, le=34)
    income_band: int | None = Field(ge=0, le=20)
    work_band: int = Field(ge=0, le=34)


class Past(Item):
    saved: bool


class Request(BaseModel):
    model_config = ConfigDict(extra="forbid")
    item: Item
    history: list[Past] = Field(max_length=300)


MODEL_VERSION = "2.5.0"
ModelName = Literal["logistic", "forest"]


class Evaluation(BaseModel):
    name: ModelName
    brier: float
    accuracy: float
    precision: float
    recall: float
    f1: float
    importance: dict[str, float]
    correct: int
    # Actual skipped / purchased rows, predicted skipped / purchased columns.
    matrix: list[list[int]]


class Influence(BaseModel):
    feature: Literal["category", "reason", "hour", "price", "work", "income"]
    points: float


class Estimate(BaseModel):
    version: str = MODEL_VERSION
    comparison: list[Evaluation] = Field(default_factory=list)
    selected: ModelName | None = None
    baseline: float | None = None
    influences: list[Influence] = Field(default_factory=list)
    status: Literal["need_history", "unreliable", "ready"]
    samples: int
    validation_size: int = 0
    probability: float | None = None


def features(item: Item):
    angle = 2 * pi * item.hour / 24
    return {
        "category": item.category,
        "reason": item.reason or "unknown",
        "sin_hour": sin(angle),
        "cos_hour": cos(angle),
        "price": item.price_band,
        "work": item.work_band,
        "income": str(item.income_band),
    }


def model(name: ModelName):
    from sklearn.feature_extraction import DictVectorizer
    from sklearn.linear_model import LogisticRegression
    from sklearn.ensemble import RandomForestClassifier
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import StandardScaler

    vectorizer = DictVectorizer(sparse=False)
    if name == "forest":
        return make_pipeline(
            vectorizer,
            RandomForestClassifier(
                n_estimators=80,
                min_samples_leaf=3,
                max_depth=5,
                random_state=42,
                n_jobs=1,
            ),
        )
    return make_pipeline(
        vectorizer, StandardScaler(), LogisticRegression(C=0.1, max_iter=300)
    )


FEATURES = {
    "reason": ["reason"],
    "category": ["category"],
    "hour": ["sin_hour", "cos_hour"],
    "price": ["price"],
    "work": ["work"],
    "income": ["income"],
}


def permutation_importance(estimator, rows, labels, loss):
    """Brier loss increase on the holdout. Hour components move together."""
    rng = Random(42)
    output = {}
    for feature, cols in FEATURES.items():
        variants = []
        for _ in range(5):
            order = list(rows)
            rng.shuffle(order)
            variants.extend(
                {**a, **{key: b[key] for key in cols}} for a, b in zip(rows, order)
            )
        scores = estimator.predict_proba(variants)[:, 1]
        output[feature] = round(
            float(
                sum((p - y) ** 2 for p, y in zip(scores, labels * 5)) / len(scores)
                - loss
            ),
            5,
        )
    return output


def explain(estimator, item, history, probability):
    # Replace one group at a time, preserving the joint sine/cosine encoding.
    groups = FEATURES
    effects = []
    for key, columns in groups.items():
        variants = [{**item, **{c: row[c] for c in columns}} for row in history]
        mean = estimator.predict_proba(variants)[:, 1].mean()
        points = round(float(probability - mean) * 100, 1)
        if abs(points) >= 0.1:
            effects.append(Influence(feature=key, points=points))
    return sorted(effects, key=lambda e: abs(e.points), reverse=True)[:3]


@router.post("/prediction", response_model=Estimate)
def predict(request: Request) -> Estimate:
    """Estimate skipping the purchase, not a psychological diagnosis."""
    rows = request.history
    n = len(rows)
    cut = n - n // 4
    labels = [int(row.saved) for row in rows]
    train, test = labels[:cut], labels[cut:]
    if (
        n < 40
        or min(train.count(0), train.count(1)) < 8
        or min(test.count(0), test.count(1)) < 2
    ):
        return Estimate(status="need_history", samples=n)
    x = [features(row) for row in rows]
    base = sum(train) / len(train)
    baseline = sum((base - y) ** 2 for y in test) / len(test)
    comparison = []
    for name in ("logistic", "forest"):
        estimator = model(name).fit(x[:cut], train)
        scores = estimator.predict_proba(x[cut:])[:, 1]
        loss = sum((p - y) ** 2 for p, y in zip(scores, test)) / len(test)
        matrix = [[0, 0], [0, 0]]
        for actual, score in zip(test, scores):
            matrix[1 - actual][int(score < 0.5)] += 1
        (tp, fn), (fp, tn) = matrix
        comparison.append(
            Evaluation(
                name=name,
                accuracy=(tp + tn) / len(test),
                precision=tp / max(1, tp + fp),
                recall=tp / max(1, tp + fn),
                f1=2 * tp / max(1, 2 * tp + fp + fn),
                importance=permutation_importance(estimator, x[cut:], test, loss),
                brier=float(loss),
                correct=matrix[0][0] + matrix[1][1],
                matrix=matrix,
            )
        )
    best = min(comparison, key=lambda e: e.brier)
    result = Estimate(
        status="unreliable",
        samples=n,
        validation_size=len(test),
        comparison=comparison,
        baseline=baseline,
    )
    if best.brier + 0.01 >= baseline:
        return result
    estimator = model(best.name).fit(x, labels)
    item = features(request.item)
    probability = estimator.predict_proba([item])[0, 1]
    result.status = "ready"
    result.selected = best.name
    result.probability = round(float(probability), 3)
    result.influences = explain(estimator, item, x, probability)
    return result
