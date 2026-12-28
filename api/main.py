"""THAW local service. No credentials or user database required."""

import asyncio
import json
import math
import re
from html import unescape
from html.parser import HTMLParser
from typing import Literal
from urllib.parse import urlsplit, urljoin

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from access import protect
from insights import router
from prediction import router as predictions
from pydantic import BaseModel, Field

app = FastAPI(title="THAW", version="2.5")
app.middleware("http")(protect)
app.include_router(router)
app.include_router(predictions)


@app.get("/health")
def health():
    return {"status": "ok", "version": app.version}


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        f"http://{host}:{port}"
        for host in ("127.0.0.1", "localhost")
        for port in (8081, 8090, 19006)
    ],
    allow_methods=["POST"],
    allow_headers=["Content-Type", "Authorization"],
)
STORES = {
    "www.trendyol.com",
    "www.amazon.com.tr",
    "www.hepsiburada.com",
    "www.apple.com",
}


ALIASES = {host.removeprefix("www."): host for host in STORES}
ALIASES.update(
    {"m.trendyol.com": "www.trendyol.com", "m.hepsiburada.com": "www.hepsiburada.com"}
)
SHORT = {
    "ty.gl": "www.trendyol.com",
    "ty.link": "www.trendyol.com",
    "app.hb.biz": "www.hepsiburada.com",
    "amzn.eu": "www.amazon.com.tr",
    "amzn.to": "www.amazon.com.tr",
}


def listing(value):
    url = urlsplit(value)
    host = ALIASES.get(url.netloc.lower(), url.netloc.lower())
    if (
        url.scheme != "https"
        or (host not in STORES and host not in SHORT)
        or not url.path.startswith("/")
        or url.path.startswith("//")
        or len(value) > 2048
    ):
        raise ValueError()
    return host, "https://" + host + url.path


class Link(BaseModel):
    url: str = Field(min_length=9, max_length=2048)


class Decisions(BaseModel):
    choices: list[Literal["saved", "bought"]] = Field(min_length=1, max_length=500)


@app.post("/analysis")
def analysis(data: Decisions):
    count = len(data.choices)
    return {
        "count": count,
        "percent": round(100 * data.choices.count("saved") / count, 1),
    }


class ProductParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.active = False
        self.blocks = []
        self.title = ""
        self.in_title = False
        self.meta = {}

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "title":
            self.in_title = True
        if (
            tag == "script"
            and (attrs.get("type") or "").lower().split(";")[0].strip()
            == "application/ld+json"
        ):
            self.active = True
        elif tag == "meta" or (
            attrs.get("itemprop") and ("content" in attrs or tag == "link")
        ):
            key = attrs.get("property") or attrs.get("name") or attrs.get("itemprop")
            self.meta.setdefault(key, attrs.get("content") or attrs.get("href"))

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        if tag == "script":
            self.active = False

    def handle_data(self, text):
        if self.in_title:
            self.title = (self.title + text)[:180]
        if self.active:
            try:
                self.blocks.append(json.loads(text))
            except (ValueError, RecursionError):
                pass


def result(name, amount, currency):
    if (
        not isinstance(name, str)
        or not name.strip()
        or str(currency).upper().strip() not in ("TRY", "TL", "₺")
    ):
        return None
    try:
        raw = re.sub(r"\s|₺|TRY|TL", "", str(amount), flags=re.I)
        if re.fullmatch(r"\d{1,3}(?:[.]\d{3})+(?:,\d{1,2})?", raw):
            raw = raw.replace(".", "")
        elif re.fullmatch(r"\d{1,3}(?:,\d{3})+[.]\d{1,2}", raw):
            raw = raw.replace(",", "")
        if not re.fullmatch(r"\d+(?:[.,]\d+)?", raw):
            return None
        price = float(raw.replace(",", "."))
    except (ValueError, TypeError):
        return None
    if math.isfinite(price) and 0.01 <= price < 1e10:
        return {"name": " ".join(unescape(name).split())[:75], "price": round(price, 2)}


def with_image(item, meta, image=None):
    if isinstance(image, list):
        image = next(iter(image), None)
    if isinstance(image, dict):
        image = image.get("url") or image.get("contentUrl")
    for value in (image, meta.get("og:image"), meta.get("twitter:image")):
        if (
            isinstance(value, str)
            and len(value) <= 2048
            and re.fullmatch(
                r"https://(?:[\w-]+\.)*(?:hepsiburada\.net|dsmcdn\.com|trendyolcdn\.com|tycdn\.com|media-amazon\.com|ssl-images-amazon\.com|apple\.com|cdn-apple\.com|hepsiburada\.com|trendyol\.com)/[^\s\\]+",
                value,
                re.I,
            )
        ):
            return {**item, "image": value}
    return item


def extract(html, allow_preview=False):
    preview = None
    parser = ProductParser()
    parser.feed(html)
    m = parser.meta
    name = m.get("og:title") or m.get("twitter:title") or m.get("name") or parser.title
    stack = list(reversed(parser.blocks))
    while stack:
        node = stack.pop()
        if isinstance(node, list):
            stack.extend(reversed(node))
        elif isinstance(node, dict):
            if "@graph" in node:
                stack.append(node["@graph"])
            if "mainEntity" in node:
                stack.append(node["mainEntity"])
            types = node.get("@type", [])
            kinds = types if isinstance(types, list) else [types]
            if not any(
                t
                in (
                    "Product",
                    "https://schema.org/Product",
                    "http://schema.org/Product",
                )
                for t in kinds
            ):
                continue
            if allow_preview and node.get("name") and isinstance(node["name"], str):
                item = with_image(
                    {"name": node["name"][:75], "price": None}, m, node.get("image")
                )
                if item.get("image") and not preview:
                    preview = item
            offers = node.get("offers", [])
            for offer in offers if isinstance(offers, list) else [offers]:
                if isinstance(offer, dict):
                    spec = offer.get("priceSpecification")
                    for source in [
                        offer,
                        *(spec if isinstance(spec, list) else [spec]),
                    ]:
                        if (
                            isinstance(source, dict)
                            and "strikethrough"
                            in str(source.get("priceType", "")).lower()
                        ):
                            continue
                        if not isinstance(source, dict):
                            continue
                        row = result(
                            node.get("name") or name,
                            source.get("price", source.get("lowPrice")),
                            source.get("priceCurrency") or offer.get("priceCurrency"),
                        )
                        if row:
                            return with_image(row, m, node.get("image"))
    for key in ("twitter:data1", "twitter:data2", "product:price", "og:price"):
        value = m.get(key)
        if value and re.search(r"₺|\b(?:TL|TRY)\b", value, re.I):
            row = result(name, value, "TRY")
            if row:
                return with_image(row, m)
    for key, unit in [
        ("product:price:amount", "product:price:currency"),
        ("og:price:amount", "og:price:currency"),
        ("price", "priceCurrency"),
        ("product:price", "product:price:currency"),
        ("og:price", "og:price:currency"),
    ]:
        row = result(name, m.get(key), m.get(unit))
        if row:
            return with_image(row, m)
    if allow_preview and name and (m.get("og:type") or "").startswith("product"):
        item = with_image({"name": name[:75], "price": None}, m)
        if item.get("image") and not preview:
            preview = item
    return preview


@app.post("/product")
async def product(data: Link):
    try:
        host, target = listing(data.url)
        expected = SHORT.get(host, host)
        async with (
            asyncio.timeout(8),
            httpx.AsyncClient(
                timeout=6, follow_redirects=False, trust_env=False
            ) as client,
        ):
            for _ in range(4):
                async with client.stream(
                    "GET",
                    target,
                    headers={
                        "Accept": "text/html",
                        "Accept-Encoding": "identity",
                        "Accept-Language": "tr-TR,tr;q=0.9",
                    },
                ) as resp:
                    if resp.status_code in (301, 302, 303, 307, 308):
                        location = resp.headers.get("location")
                        if not location:
                            raise ValueError()
                        host, target = listing(urljoin(target, location))
                        if SHORT.get(host, host) != expected:
                            raise ValueError()
                        continue
                    if (
                        host in SHORT
                        or resp.headers.get("content-encoding", "identity")
                        != "identity"
                        or resp.status_code != 200
                        or "text/html" not in resp.headers.get("content-type", "")
                    ):
                        raise ValueError()
                    page = bytearray()
                    async for chunk in resp.aiter_bytes():
                        page.extend(chunk)
                        if len(page) > 2500000:
                            raise ValueError()
                    item = extract(page.decode("utf-8", "replace"), allow_preview=True)
                    if item:
                        return item
                    break
    except (TimeoutError, httpx.HTTPError, httpx.InvalidURL, ValueError):
        pass
    raise HTTPException(422, "Mağaza veya TRY fiyatı doğrulanamadı. Ürünü elle ekle.")
