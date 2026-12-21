
import numpy as np
import pandas as pd
from scipy.optimize import minimize

TRADING_DAYS = 252


def optimize_portfolio(
    prices,
    capital,
    objective="Balanced",
    risk_free_rate=0.0
):
    prices = pd.DataFrame(prices, dtype=float)

    if prices.shape[1] < 2:
        raise ValueError("Select at least two assets.")

    if not np.isfinite(prices.to_numpy()).all():
        raise ValueError("Invalid or missing historical prices.")

    if (prices <= 0).any().any():
        raise ValueError("Prices must be positive.")

    if not np.isfinite(capital) or capital <= 0:
        raise ValueError("Capital must be positive.")

    returns = prices.pct_change(fill_method=None).dropna()

    if len(returns) < 30:
        raise ValueError("Insufficient historical data.")

    expected_returns = returns.mean().to_numpy() * TRADING_DAYS
    covariance = returns.cov().to_numpy() * TRADING_DAYS

    assets = prices.columns.tolist()
    n = len(assets)

    def portfolio_return(weights):
        return float(weights @ expected_returns)

    def portfolio_variance(weights):
        return float(weights @ covariance @ weights)

    def portfolio_volatility(weights):
        return np.sqrt(max(portfolio_variance(weights), 0))

    def sharpe_ratio(weights):
        volatility = portfolio_volatility(weights)

        if volatility < 1e-10:
            return 0.0

        return (
            portfolio_return(weights) - risk_free_rate
        ) / volatility

    def objective_function(weights):
        if objective == "Low risk":
            return portfolio_variance(weights)

        if objective == "Balanced":
            return -sharpe_ratio(weights)

        if objective == "Growth":
            return (
                -portfolio_return(weights)
                + 0.5 * portfolio_variance(weights)
            )

        raise ValueError("Invalid investment objective.")

    initial_weights = np.full(n, 1 / n)

    bounds = [(0.0, 0.7)] * n

    constraints = [{
        "type": "eq",
        "fun": lambda weights: np.sum(weights) - 1
    }]

    result = minimize(
        objective_function,
        initial_weights,
        method="SLSQP",
        bounds=bounds,
        constraints=constraints,
        options={"maxiter": 1000, "ftol": 1e-10}
    )

    if not result.success:
        raise ValueError("Portfolio optimization failed.")

    weights = np.clip(result.x, 0, 0.7)
    weights /= weights.sum()

    return {
        "objective": objective,
        "capital": capital,
        "expected_return": round(
            portfolio_return(weights) * 100, 2
        ),
        "annual_volatility": round(
            portfolio_volatility(weights) * 100, 2
        ),
        "sharpe_ratio": round(sharpe_ratio(weights), 4),
        "allocation": [
            {
                "symbol": asset,
                "weight": round(float(weight) * 100, 4),
                "amount": round(float(weight) * capital, 2)
            }
            for asset, weight in zip(assets, weights)
        ],
        "correlation": returns.corr().to_dict(),
        "covariance": returns.cov().mul(TRADING_DAYS).to_dict()
    }
