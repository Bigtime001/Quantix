
import json

from market_data import build_price_matrix
from optimizer import optimize_portfolio

stocks = [
    {
        "symbol": "AAPL",
        "country": "United States"
    },
    {
        "symbol": "MSFT",
        "country": "United States"
    },
    {
        "symbol": "GTCO",
        "country": "Nigeria"
    }
]

print("Fetching historical market data...")

prices = build_price_matrix(
    stocks,
    currency="NGN"
)

print("\nHistorical observations:", len(prices))
print("Start date:", prices.index.min())
print("End date:", prices.index.max())

print("\nLatest historical prices in NGN:")
print(prices.tail())

result = optimize_portfolio(
    prices=prices,
    capital=1000000,
    objective="Balanced"
)

print("\nOPTIMIZED PORTFOLIO")
print(json.dumps(result, indent=2))
