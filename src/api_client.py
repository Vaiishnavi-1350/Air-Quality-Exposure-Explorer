
import os
from io import StringIO

import pandas as pd
import requests
from dotenv import load_dotenv

load_dotenv()

API_KEY = os.getenv("XKDR_API_KEY")

BASE_URL = "https://airquality.xkdr.org/v1/measurements"


def fetch_daily_data(
    parameter,
    start_date,
    end_date,
    city="Pune"
):
    """
    Fetch daily air-quality measurements for a city
    and a selected pollutant.
    """

    if not API_KEY:
        raise ValueError(
            "API key missing. Check your .env file."
        )

    headers = {
        "Authorization": f"Bearer {API_KEY}"
    }

    params = {
        "city": city,
        "parameter": parameter,
        "start": start_date,
        "end": end_date,
        "agg": "daily",
        "format": "csv"
    }

    try:
        response = requests.get(
            BASE_URL,
            headers=headers,
            params=params,
            timeout=60
        )

        response.raise_for_status()

        df = pd.read_csv(
            StringIO(response.text)
        )

        if df.empty:
            print("No data found for the selected filters.")
            return df

        df["period_start"] = pd.to_datetime(
            df["period_start"]
        )

        print(
            f"Successfully fetched {len(df)} records "
            f"for {parameter}"
        )

        return df

    except requests.exceptions.RequestException as error:
        raise RuntimeError(
            f"API request failed: {error}"
        ) from error
