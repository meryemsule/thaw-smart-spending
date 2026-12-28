"""Stateless reporting over de-identified, completed decisions."""

from datetime import date, timedelta
from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict, Field, model_validator

router = APIRouter(prefix="/v1", tags=["Statistics"])
Category = Literal["head", "shoe", "bag", "box"]


Reason = Literal["mood", "like", "sale", "bored", "reward", "need"]


class Decision(BaseModel):
    model_config = ConfigDict(extra="forbid")
    day: date = Field(description="Calendar date in the user's time zone")
    status: Literal["saved", "bought"]
    category: Category
    reason: Reason | None = None
    kurus: int = Field(strict=True, gt=0, le=10**12)
    minutes: int = Field(strict=True, ge=0, le=2 * 10**11)


class Query(BaseModel):
    model_config = ConfigDict(extra="forbid")
    end: date = Field(ge=date(1970, 1, 1))
    days: Literal[7, 30, 90]
    decisions: list[Decision] = Field(max_length=5000)

    @model_validator(mode="after")
    def check_dates(self):
        if any(row.day > self.end for row in self.decisions):
            raise ValueError("A decision cannot occur after the report date")
        return self


class Period(BaseModel):
    saved: int = 0
    bought: int = 0
    saved_kurus: int = 0
    spent_kurus: int = 0
    minutes: int = 0

    def add(self, row: Decision):
        if row.status == "saved":
            self.saved += 1
            self.saved_kurus += row.kurus
            self.minutes += row.minutes
        else:
            self.bought += 1
            self.spent_kurus += row.kurus


class Bucket(Period):
    start: date
    end: date


class Outcomes(BaseModel):
    saved: int = 0
    bought: int = 0


class Report(BaseModel):
    reasons: dict[Reason, Outcomes] = Field(default_factory=dict)
    current: Period
    previous: Period
    buckets: list[Bucket]
    categories: dict[Category, int]


@router.post("/insights", response_model=Report)
def insights(query: Query) -> Report:
    """Compare equal rolling periods. All money is expressed in kuruş."""
    width = {7: 1, 30: 5, 90: 15}[query.days]
    first = query.end - timedelta(days=query.days - 1)
    result = Report(
        current=Period(),
        previous=Period(),
        categories={},
        buckets=[
            Bucket(
                start=first + timedelta(days=i),
                end=first + timedelta(days=i + width - 1),
            )
            for i in range(0, query.days, width)
        ],
    )
    for row in query.decisions:
        offset = (row.day - first).days
        if offset < -query.days:
            continue
        if offset < 0:
            result.previous.add(row)
            continue
        result.current.add(row)
        if row.reason:
            outcomes = result.reasons.setdefault(row.reason, Outcomes())
            if row.status == "saved":
                outcomes.saved += 1
            else:
                outcomes.bought += 1
        result.buckets[offset // width].add(row)
        if row.status == "saved":
            result.categories[row.category] = (
                result.categories.get(row.category, 0) + row.kurus
            )
    return result
