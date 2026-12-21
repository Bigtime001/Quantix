
import math
import pandas as pd

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import Literal

from optimizer import optimize_portfolio
from market_data import build_price_matrix
from backtest import backtest_portfolio


app = FastAPI(
    title="Quantix Quantitative Engine",
    version="1.1.0"
)


class PortfolioRequest(BaseModel):
    prices: dict[str, list[float]]
    capital: float = Field(gt=0, allow_inf_nan=False)
    objective: Literal[
        "Low risk", "Balanced", "Growth"
    ] = "Balanced"
    risk_free_rate: float = Field(
        default=0.0,
        allow_inf_nan=False
    )


class Stock(BaseModel):
    symbol: str = Field(min_length=1, max_length=30)
    country: Literal["United States", "Nigeria"]


class LivePortfolioRequest(BaseModel):
    stocks: list[Stock] = Field(min_length=2, max_length=6)
    capital: float = Field(gt=0, allow_inf_nan=False)

    currency: Literal[
        "NGN", "USD", "GBP", "EUR", "JPY",
        "CAD", "ZAR", "AUD", "INR", "CHF"
    ] = "NGN"

    objective: Literal[
        "Low risk", "Balanced", "Growth"
    ] = "Balanced"


def clean_correlations(result):
    result["correlation"] = {
        asset: {
            other: value if math.isfinite(value) else None
            for other, value in correlations.items()
        }
        for asset, correlations in result["correlation"].items()
    }

    return result


def get_live_prices(request):
    prices = build_price_matrix(
        [stock.model_dump() for stock in request.stocks],
        request.currency
    )

    prices = prices.loc[
        prices.index < pd.Timestamp.today().normalize()
    ]

    if len(prices) < 61:
        raise ValueError("Insufficient historical data.")

    return prices


@app.get("/")
def home():
    return {
        "engine": "Quantix",
        "status": "operational",
        "version": "1.1.0"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/optimize")
def optimize(request: PortfolioRequest):
    try:
        result = optimize_portfolio(
            prices=request.prices,
            capital=request.capital,
            objective=request.objective,
            risk_free_rate=request.risk_free_rate
        )

        return clean_correlations(result)

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@app.post("/optimize/live")
def optimize_live(request: LivePortfolioRequest):
    try:
        prices = get_live_prices(request)

        result = optimize_portfolio(
            prices=prices,
            capital=request.capital,
            objective=request.objective
        )

        result = clean_correlations(result)

        result["currency"] = request.currency
        result["observations"] = len(prices)
        result["start_date"] = str(prices.index.min().date())
        result["end_date"] = str(prices.index.max().date())

        return result

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        print("Optimization error:", type(error).__name__)

        raise HTTPException(
            status_code=502,
            detail="Historical market data service unavailable."
        )


@app.post("/backtest/live")
def backtest_live(request: LivePortfolioRequest):
    try:
        prices = get_live_prices(request)

        result = backtest_portfolio(
            prices=prices,
            capital=request.capital,
            objective=request.objective
        )

        result["currency"] = request.currency

        return result

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        print("Backtesting error:", type(error).__name__)

        raise HTTPException(
            status_code=502,
            detail="Unable to complete backtesting."
        )

from monte_carlo import simulate_portfolio


class SimulationRequest(LivePortfolioRequest):
    horizon: int = Field(default=252, ge=1, le=756)
    simulations: int = Field(
        default=10000,
        ge=1000,
        le=20000
    )


@app.post("/simulate/live")
def simulate_live(request: SimulationRequest):
    try:
        prices = get_live_prices(request)

        result = simulate_portfolio(
            prices=prices,
            capital=request.capital,
            objective=request.objective,
            horizon=request.horizon,
            simulations=request.simulations
        )

        result["currency"] = request.currency
        result["observations"] = len(prices)
        result["start_date"] = str(prices.index.min().date())
        result["end_date"] = str(prices.index.max().date())

        return result

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        print("Simulation error:", type(error).__name__)

        raise HTTPException(
            status_code=502,
            detail="Unable to complete simulation."
        )


from risk import analyze_risk


@app.post("/risk/live")
def risk_live(request: LivePortfolioRequest):
    try:
        prices = get_live_prices(request)

        result = analyze_risk(
            prices=prices,
            capital=request.capital,
            objective=request.objective
        )

        result["currency"] = request.currency
        result["observations"] = len(prices)
        result["start_date"] = str(prices.index.min().date())
        result["end_date"] = str(prices.index.max().date())

        return result

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        print("Risk analysis error:", type(error).__name__)

        raise HTTPException(
            status_code=502,
            detail="Unable to complete risk analysis."
        )
