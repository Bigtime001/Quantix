
import numpy as np
import pandas as pd

from optimizer import optimize_portfolio


def simulate_portfolio(
    prices,
    capital,
    objective="Balanced",
    horizon=252,
    simulations=10000
):
    prices = pd.DataFrame(prices).sort_index()

    if len(prices) < 61:
        raise ValueError("Insufficient historical data.")

    if not np.isfinite(prices.to_numpy()).all():
        raise ValueError("Invalid historical prices.")

    if (prices <= 0).any().any():
        raise ValueError("Prices must be positive.")

    if not 1 <= horizon <= 756:
        raise ValueError("Invalid simulation horizon.")

    if not 1000 <= simulations <= 20000:
        raise ValueError("Invalid simulation count.")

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

    log_returns = np.log(prices / prices.shift(1)).dropna()

    mean_returns = log_returns.mean().to_numpy()
    covariance = log_returns.cov().to_numpy()

    rng = np.random.default_rng()

    asset_growth = np.ones(
        (simulations, len(weights))
    )

    portfolio_values = np.full(simulations, capital)

    history = [{
        "day": 0,
        "p5": capital,
        "p25": capital,
        "median": capital,
        "p75": capital,
        "p95": capital
    }]

    for day in range(1, horizon + 1):

        daily_returns = rng.multivariate_normal(
            mean_returns,
            covariance,
            size=simulations
        )

        asset_growth *= np.exp(daily_returns)

        portfolio_values = (
            asset_growth @ weights
        ) * capital

        if not np.isfinite(portfolio_values).all():
            raise ValueError("Simulation produced invalid values.")

        percentiles = np.percentile(
            portfolio_values,
            [5, 25, 50, 75, 95]
        )

        history.append({
            "day": day,
            "p5": round(float(percentiles[0]), 2),
            "p25": round(float(percentiles[1]), 2),
            "median": round(float(percentiles[2]), 2),
            "p75": round(float(percentiles[3]), 2),
            "p95": round(float(percentiles[4]), 2)
        })

    final_values = portfolio_values
    losses = capital - final_values

    var_95 = np.percentile(losses, 95)
    cvar_95 = losses[losses >= var_95].mean()

    return {
        "capital": capital,
        "objective": objective,
        "strategy": "Buy and hold",
        "simulations": simulations,
        "horizon": horizon,

        "expected_final_value": round(
            float(final_values.mean()), 2
        ),

        "median_final_value": round(
            float(np.median(final_values)), 2
        ),

        "probability_of_profit": round(
            float(np.mean(final_values > capital) * 100), 2
        ),

        "probability_of_loss": round(
            float(np.mean(final_values < capital) * 100), 2
        ),

        "probability_of_break_even": round(
            float(np.mean(final_values == capital) * 100), 2
        ),

        "pessimistic_value": round(
            float(np.percentile(final_values, 5)), 2
        ),

        "optimistic_value": round(
            float(np.percentile(final_values, 95)), 2
        ),

        "value_at_risk_95": round(float(var_95), 2),

        "expected_shortfall_95": round(float(cvar_95), 2),

        "allocation": optimization["allocation"],
        "history": history
    }
