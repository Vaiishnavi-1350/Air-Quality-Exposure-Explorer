
import requests
import pandas as pd
from pathlib import Path

# ==========================================
# PHASE 3: WEATHER DATA COLLECTION
# ==========================================

API_URL = "https://archive-api.open-meteo.com/v1/archive"

START_DATE = "2024-01-01"
END_DATE = "2024-12-31"

# Representative city-centre coordinates.
# These are NOT individual pollution station coordinates.

CITIES = {
    "Pune": {
        "latitude": 18.5204,
        "longitude": 73.8567
    },
    "Mumbai": {
        "latitude": 19.0760,
        "longitude": 72.8777
    }
}

DAILY_VARIABLES = [
    "temperature_2m_mean",
    "temperature_2m_max",
    "temperature_2m_min",
    "precipitation_sum",
    "relative_humidity_2m_mean",
    "wind_speed_10m_mean",
    "wind_speed_10m_max",
    "cloud_cover_mean"
]


def fetch_weather(city, coordinates):

    params = {
        "latitude": coordinates["latitude"],
        "longitude": coordinates["longitude"],
        "start_date": START_DATE,
        "end_date": END_DATE,
        "daily": ",".join(DAILY_VARIABLES),
        "timezone": "Asia/Kolkata",
        "temperature_unit": "celsius",
        "wind_speed_unit": "kmh",
        "precipitation_unit": "mm"
    }

    print(f"\nFetching weather data for {city}...")

    response = requests.get(
        API_URL,
        params=params,
        timeout=60
    )

    response.raise_for_status()

    data = response.json()

    if "daily" not in data:
        raise ValueError(
            f"Daily weather data missing for {city}"
        )

    weather_df = pd.DataFrame(data["daily"])

    weather_df["city_name"] = city
    weather_df["latitude"] = coordinates["latitude"]
    weather_df["longitude"] = coordinates["longitude"]

    weather_df.rename(
        columns={"time": "date"},
        inplace=True
    )

    weather_df["date"] = pd.to_datetime(
        weather_df["date"],
        errors="coerce"
    )

    weather_df["year"] = weather_df["date"].dt.year
    weather_df["month"] = weather_df["date"].dt.month

    return weather_df


def main():

    weather_frames = []

    for city, coordinates in CITIES.items():

        city_weather = fetch_weather(
            city,
            coordinates
        )

        print(
            f"{city}: {len(city_weather)} daily records"
        )

        weather_frames.append(city_weather)

    weather_df = pd.concat(
        weather_frames,
        ignore_index=True
    )

    # Validate date range
    weather_df = weather_df[
        weather_df["date"].between(
            START_DATE,
            END_DATE
        )
    ].copy()

    # Sort records
    weather_df.sort_values(
        ["city_name", "date"],
        inplace=True
    )

    # Save weather dataset
    output_path = Path("data/weather_daily_2024.csv")

    output_path.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    weather_df.to_csv(
        output_path,
        index=False
    )

    # ==========================================
    #  WEATHER AND POLLUTION INTEGRATION
    # ==========================================

    print("\n========== WEATHER INTEGRATION ==========")

    pollution_path = Path(
        "data/air_quality_dashboard_2024.csv"
    )

    pollution_df = pd.read_csv(
        pollution_path,
        parse_dates=["date"]
    )

    # Select weather columns required for integration
    weather_merge_df = weather_df[
        [
            "date",
            "city_name",
            *DAILY_VARIABLES,
            "latitude",
            "longitude"
        ]
    ].copy()

    # Rename coordinates to clarify their meaning
    weather_merge_df.rename(
        columns={
            "latitude": "weather_latitude",
            "longitude": "weather_longitude"
        },
        inplace=True
    )

    # Merge using city and calendar date
    merged_df = pollution_df.merge(
        weather_merge_df,
        on=["city_name", "date"],
        how="left",
        validate="many_to_one",
        indicator=True
    )

    # Identify matched and unmatched records
    merged_df["weather_match_status"] = (
        merged_df["_merge"].map({
            "both": "matched",
            "left_only": "unmatched"
        })
    )

    unmatched_count = (
        merged_df["_merge"] == "left_only"
    ).sum()

    matched_count = (
        merged_df["_merge"] == "both"
    ).sum()

    merged_df.drop(
        columns=["_merge"],
        inplace=True
    )

    # Save integrated dataset
    output_path = Path(
        "data/air_quality_weather_2024.csv"
    )

    merged_df.to_csv(
        output_path,
        index=False
    )

    print("\nPollution records:", len(pollution_df))
    print("Integrated records:", len(merged_df))
    print("Weather matched:", matched_count)
    print("Weather unmatched:", unmatched_count)

    print("\nWeather match status:")
    print(
        merged_df["weather_match_status"].value_counts(
            dropna=False
        )
    )

    print("\nMissing weather values:")
    print(
        merged_df[DAILY_VARIABLES].isnull().sum()
    )

    print("\nIntegrated dataset shape:", merged_df.shape)

    print("\nSaved:", output_path)

    print("\nPHASE 3 WEATHER INTEGRATION COMPLETED")

    print("\n========== WEATHER DATA SUMMARY ==========")

    print("Shape:", weather_df.shape)

    print("\nRecords by city:")
    print(weather_df["city_name"].value_counts())

    print("\nDate range:")
    print(weather_df["date"].min())
    print(weather_df["date"].max())

    print("\nMissing values:")
    print(weather_df.isnull().sum())

    print("\nDuplicate city-date records:")
    print(
        weather_df.duplicated(
            subset=["city_name", "date"]
        ).sum()
    )

    print("\nSaved:", output_path)

    print("\nPHASE 3 WEATHER COLLECTION COMPLETED")


if __name__ == "__main__":
    main()
