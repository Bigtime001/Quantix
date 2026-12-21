
import os
import httpx
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

kobo_key = os.getenv("KOBO_API_KEY")
twelve_key = os.getenv("TWELVE_DATA_API_KEY")

with httpx.Client(timeout=30) as client:

    # Nigerian stock history
    try:
        response = client.get(
            "https://koboterminal.com/api/ngxdata/prices/GTCO",
            headers={"X-API-Key": kobo_key},
            params={"days": 365}
        )

        data = response.json()

        print("\nKOBO TERMINAL")
        print("Status:", response.status_code)
        print("Historical records:", len(data.get("prices", [])))

        if not data.get("prices"):
            print("Message:", data.get("message", data.get("error")))

    except Exception as e:
        print("Kobo request failed:", type(e).__name__)

    # US stock history
    try:
        response = client.get(
            "https://api.twelvedata.com/time_series",
            params={
                "symbol": "AAPL",
                "interval": "1day",
                "outputsize": 365,
                "apikey": twelve_key
            }
        )

        data = response.json()

        print("\nTWELVE DATA")
        print("Status:", response.status_code)
        print("Historical records:", len(data.get("values", [])))

        if not data.get("values"):
            print("Message:", data.get("message"))

    except Exception as e:
        print("Twelve Data request failed:", type(e).__name__)

    # Historical exchange rates
    try:
        response = client.get(
            "https://api.twelvedata.com/time_series",
            params={
                "symbol": "USD/NGN",
                "interval": "1day",
                "outputsize": 365,
                "apikey": twelve_key
            }
        )

        data = response.json()

        print("\nHISTORICAL FX")
        print("Status:", response.status_code)
        print("Historical records:", len(data.get("values", [])))

        if not data.get("values"):
            print("Message:", data.get("message"))

    except Exception as e:
        print("FX request failed:", type(e).__name__)
