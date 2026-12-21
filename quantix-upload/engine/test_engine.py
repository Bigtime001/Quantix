
import numpy as np
import json

from optimizer import optimize_portfolio

rng = np.random.default_rng(42)

prices = {
    "DEMO-A": (
        150 * np.cumprod(
            1 + rng.normal(0.0008, 0.015, 252)
        )
    ).tolist(),

    "DEMO-B": (
        350 * np.cumprod(
            1 + rng.normal(0.0005, 0.009, 252)
        )
    ).tolist(),

    "DEMO-C": (
        200 * np.cumprod(
            1 + rng.normal(0.001, 0.022, 252)
        )
    ).tolist()
}

for objective in ["Low risk", "Balanced", "Growth"]:
    result = optimize_portfolio(
        prices=prices,
        capital=1000000,
        objective=objective
    )

    print(json.dumps(result, indent=2))
