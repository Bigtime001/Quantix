
import numpy as np
import pandas as pd

from optimizer import optimize_portfolio


def analyze_risk(
    prices,
    capital,
    objective="Balanced"
):
    prices = pd.DataFrame(prices, dtype=float).sort_index()

    if len(prices) < 61:
        raise ValueError("Insufficient historical data.")

    if not np.isfinite(prices.to_numpy()).all():
        raise ValueError("Invalid historical prices.")

    if (prices <= 0).any().any():
        raise ValueError("Prices must be positive.")

    optimization = optimize_portfolio(
        prices=prices,
        capital=capital,
        objective=objective
    )

    weight_map = {
        item["symbol"]: item["weight"] / 100
        for item in optimization["allocation"]
    }

    weights = np.array([
        weight_map[asset]
        for asset in prices.columns
    ])

    weights /= weights.sum()

    returns = prices.pct_change(
        fill_method=None
    ).dropna()

    covariance = returns.cov().to_numpy() * 252

    portfolio_returns = returns @ weights

    annual_return = float(
        portfolio_returns.mean() * 252
    )

    variance = float(
        weights @ covariance @ weights
    )

    volatility = np.sqrt(max(variance, 0))

    downside = np.minimum(
        portfolio_returns.to_numpy(), 0
    )

    downside_deviation = np.sqrt(
        np.mean(downside ** 2) * 252
    )

    sortino = (
        annual_return / downside_deviation
        if downside_deviation > 1e-10
        else None
    )

    wealth = np.concatenate([
        [1.0],
        (1 + portfolio_returns).cumprod().to_numpy()
    ])

    peaks = np.maximum.accumulate(wealth)

    drawdowns = wealth / peaks - 1

    max_drawdown = float(-drawdowns.min())

    annualized_growth = (
        wealth[-1] ** (252 / len(returns)) - 1
    )

    calmar = (
        annualized_growth / max_drawdown
        if max_drawdown > 1e-10
        else None
    )

    asset_volatility = np.sqrt(
        np.maximum(np.diag(covariance), 0)
    )

    diversification_ratio = (
        float(weights @ asset_volatility) / volatility
        if volatility > 1e-10
        else None
    )

    concentration = float(np.sum(weights ** 2))

    contributions = (
        weights * (covariance @ weights) / variance
        if variance > 1e-10
        else None
    )

    losses = -portfolio_returns.to_numpy()

    var_95 = np.percentile(losses, 95)

    cvar_95 = losses[
        losses >= var_95
    ].mean()

    assets = []

    for i, asset in enumerate(prices.columns):
        assets.append({
            "symbol": asset,
            "weight": round(float(weights[i]) * 100, 4),
            "annual_volatility": round(
                float(asset_volatility[i]) * 100, 2
            ),
            "risk_contribution": (
                round(float(contributions[i]) * 100, 2)
                if contributions is not None
                else None
            )
        })

    stress_tests = []

    for decline in [0.10, 0.20, 0.30, 0.40]:

        loss = capital * decline

        stress_tests.append({
            "scenario": f"All assets fall {decline * 100:.0f}%",
            "portfolio_return": -decline * 100,
            "loss": round(float(loss), 2),
            "remaining_value": round(
                float(capital - loss), 2
            )
        })

    for i, asset in enumerate(prices.columns):

        loss = capital * weights[i] * 0.30

        stress_tests.append({
            "scenario": f"{asset} falls 30%",
            "portfolio_return": round(
                float(-weights[i] * 30), 2
            ),
            "loss": round(float(loss), 2),
            "remaining_value": round(
                float(capital - loss), 2
            )
        })

    return {
        "capital": capital,
        "objective": objective,
        "annual_return": round(annual_return * 100, 2),
        "annual_volatility": round(float(volatility) * 100, 2),
        "downside_deviation": round(
            float(downside_deviation) * 100, 2
        ),
        "sortino_ratio": (
            round(float(sortino), 4)
            if sortino is not None else None
        ),
        "calmar_ratio": (
            round(float(calmar), 4)
            if calmar is not None else None
        ),
        "max_drawdown": round(max_drawdown * 100, 2),
        "diversification_ratio": (
            round(diversification_ratio, 4)
            if diversification_ratio is not None else None
        ),
        "concentration_index": round(concentration, 4),
        "effective_assets": round(1 / concentration, 2),
        "daily_var_95": round(float(var_95) * capital, 2),
        "daily_cvar_95": round(float(cvar_95) * capital, 2),
        "assets": assets,
        "stress_tests": stress_tests
    }
