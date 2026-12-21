
import numpy as np
import pandas as pd

from optimizer import optimize_portfolio


def calculate_metrics(values):
    returns = values.pct_change().dropna()

    total_return = values.iloc[-1] / values.iloc[0] - 1
    volatility = returns.std() * np.sqrt(252)

    drawdown = values / values.cummax() - 1

    sharpe = (
        returns.mean() * 252 / volatility
        if volatility > 1e-10 else 0.0
    )

    return {
        "initial_value": round(float(values.iloc[0]), 2),
        "final_value": round(float(values.iloc[-1]), 2),
        "total_return": round(float(total_return) * 100, 2),
        "profit": round(
            float(values.iloc[-1] - values.iloc[0]), 2
        ),
        "annual_volatility": round(float(volatility) * 100, 2),
        "max_drawdown": round(float(-drawdown.min()) * 100, 2),
        "sharpe_ratio": round(float(sharpe), 4)
    }


def backtest_portfolio(
    prices,
    capital,
    objective="Balanced",
    train_ratio=0.8
):
    prices = prices.sort_index().dropna()

    if len(prices) < 100:
        raise ValueError(
            "At least 100 historical observations are required."
        )

    if not 0.5 <= train_ratio <= 0.8:
        raise ValueError("Invalid training ratio.")

    split = int(len(prices) * train_ratio)

    training = prices.iloc[:split]

    # Include the final training close as the entry price.
    testing = prices.iloc[split - 1:]

    optimization = optimize_portfolio(
        prices=training,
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

    equal_weights = np.full(
        len(prices.columns),
        1 / len(prices.columns)
    )

    # Buy-and-hold simulation.
    normalized = testing.div(testing.iloc[0])

    optimized_values = (
        normalized @ weights
    ) * capital

    equal_values = (
        normalized @ equal_weights
    ) * capital

    optimized_metrics = calculate_metrics(
        optimized_values
    )

    benchmark_metrics = calculate_metrics(
        equal_values
    )

    excess_return = (
        optimized_values.iloc[-1]
        - equal_values.iloc[-1]
    ) / capital * 100

    return {
        "objective": objective,
        "capital": capital,
        "strategy": "Buy and hold",
        "training_start": str(
            training.index.min().date()
        ),
        "training_end": str(
            training.index.max().date()
        ),
        "testing_start": str(
            testing.index.min().date()
        ),
        "testing_end": str(
            testing.index.max().date()
        ),
        "training_observations": len(training),
        "testing_observations": len(testing) - 1,
        "optimized": optimized_metrics,
        "benchmark": benchmark_metrics,
        "excess_return": round(float(excess_return), 2),
        "allocation": optimization["allocation"],
        "history": [
            {
                "date": str(date.date()),
                "optimized": round(
                    float(optimized_values.loc[date]), 2
                ),
                "benchmark": round(
                    float(equal_values.loc[date]), 2
                )
            }
            for date in testing.index
        ]
    }
