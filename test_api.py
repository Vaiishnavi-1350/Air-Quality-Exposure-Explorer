
import os
import requests
from dotenv import load_dotenv

load_dotenv()

API_KEY = os.getenv("XKDR_API_KEY")
BASE_URL = "https://airquality.xkdr.org/v1"

if not API_KEY:
    raise ValueError("API key not found. Check your .env file.")

headers = {
    "Authorization": f"Bearer {API_KEY}"
}


def fetch_stations(city):
    print(f"\n{'=' * 55}")
    print(f"MONITORING STATIONS: {city.upper()}")
    print("=" * 55)

    try:
        response = requests.get(
            f"{BASE_URL}/stations",
            headers=headers,
            params={"city": city},
            timeout=30
        )

        response.raise_for_status()
        data = response.json()

        print(f"API status: {response.status_code}")
        print("\nStation response:")
        print(data)

    except requests.exceptions.RequestException as error:
        print(f"Failed to fetch stations for {city}: {error}")


if __name__ == "__main__":
    print("AIR QUALITY API - STATION DISCOVERY")

    for city in ["Pune", "Mumbai"]:
        fetch_stations(city)
