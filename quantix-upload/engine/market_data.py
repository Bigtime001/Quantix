
import os
import math
import httpx
import pandas as pd

from pathlib import Path
from dotenv import load_dotenv
from functools import lru_cache
from time import time

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

TWELVE_KEY = os.getenv("TWELVE_DATA_API_KEY")
INVESTO_KEY = os.getenv("INVESTO_API_KEY")


def parse_prices(records, date_field):
    rows = []

    for record in records:
        try:
            date = pd.Timestamp(record[date_field]).normalize()
            close = float(record["close"])

            if math.isfinite(close) and close > 0:
                rows.append((date, close))

        except (KeyError, ValueError, TypeError):
            continue

    if not rows:
        raise ValueError("No valid historical prices found.")

    series = pd.Series(
        [row[1] for row in rows],
        index=pd.DatetimeIndex([row[0] for row in rows]),
        dtype=float
    )

    return series[
        ~series.index.duplicated(keep="last")
    ].sort_index()


@lru_cache(maxsize=256)
def twelve_history(symbol, cache_bucket):
    response = httpx.get(
        "https://api.twelvedata.com/time_series",
        params={
            "symbol": symbol,
            "interval": "1day",
            "outputsize": 365,
            "apikey": TWELVE_KEY
        },
        timeout=30
    )

    response.raise_for_status()
    data = response.json()

    if not data.get("values"):
        raise ValueError(
            data.get("message", "Historical data unavailable.")
        )

    return parse_prices(data["values"], "datetime")


@lru_cache(maxsize=256)
def investo_history(symbol, cache_bucket):
    response = httpx.get(
        f"https://investo.ng/api/v1/prices/{symbol}",
        headers={
            "Authorization": f"Bearer {INVESTO_KEY}"
        },
        timeout=30
    )

    response.raise_for_status()
    data = response.json()

    if not data.get("ok") or not data.get("data"):
        raise ValueError(
            f"Historical data unavailable for {symbol}."
        )

    return parse_prices(data["data"], "date")


def get_stock_history(symbol, country):
    cache_bucket = int(time() // 3600)

    symbol = symbol.strip().upper()

    if country == "Nigeria":
        return investo_history(
            symbol, cache_bucket
        ).copy(), "NGN"

    if country == "United States":
        return twelve_history(
            symbol, cache_bucket
        ).copy(), "USD"

    raise ValueError(f"Unsupported market: {country}")


def get_fx_history(source, target):
    cache_bucket = int(time() // 3600)

    if source == target:
        return None

    if source == "NGN":
        usd_ngn = twelve_history(
            "USD/NGN", cache_bucket
        )

        if target == "USD":
            return 1 / usd_ngn

    return twelve_history(
        f"{source}/{target}",
        cache_bucket
    ).copy()


def convert_currency(prices, source, target):
    if source == target:
        return prices

    rates = get_fx_history(source, target)

    aligned_rates = rates.reindex(
        prices.index,
        method="ffill",
        tolerance=pd.Timedelta(days=5)
    )

    return (prices * aligned_rates).dropna()


def build_price_matrix(stocks, currency="NGN"):
    histories = {}

    for stock in stocks:
        symbol = stock["symbol"]
        country = stock["country"]

        prices, source_currency = get_stock_history(
            symbol,
            country
        )

        converted = convert_currency(
            prices,
            source_currency,
            currency
        )

        asset_id = f"{country}:{symbol}"

        if asset_id in histories:
            raise ValueError(f"Duplicate asset: {symbol}")

        histories[asset_id] = converted

    matrix = pd.concat(
        histories,
        axis=1,
        join="inner"
    ).dropna().sort_index()

    # Use approximately one calendar year.
    cutoff = pd.Timestamp.today().normalize() - pd.Timedelta(
        days=365
    )

    matrix = matrix.loc[matrix.index >= cutoff]

    if len(matrix) < 61:
        raise ValueError(
            "Insufficient overlapping historical prices."
        )

    return matrix
