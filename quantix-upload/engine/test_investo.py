import os
import httpx
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

response = httpx.get(
    "https://investo.ng/api/v1/prices/GTCO",
    headers={
        "Authorization": f"Bearer {os.getenv('INVESTO_API_KEY')}"
    },
    timeout=30
)

print("Status:", response.status_code)
print(response.text[:1500])