
import pandas as pd
from src.api_client import fetch_daily_data


# ==========================================
# AIRSCOPE: PUNE + MUMBAI DATA COLLECTION
# ==========================================

CITIES = ["Pune", "Mumbai"]

PARAMETERS = ["PM2.5", "PM10"]

START_DATE = "2024-01-01"
END_DATE = "2025-12-31"

all_data = []

# Generate every month from January 2024 to December 2025
months = pd.date_range(
    start=START_DATE,
    end=END_DATE,
    freq="MS"
)

# ==========================================
# FETCH DATA
# ==========================================

for city in CITIES:

    print("\n" + "=" * 55)
    print(f"FETCHING AIR QUALITY DATA: {city.upper()}")
    print("=" * 55)

    for month_start in months:

        month_end = month_start + pd.offsets.MonthEnd(0)

        start = month_start.strftime("%Y-%m-%d")
        end = month_end.strftime("%Y-%m-%d")

        print(f"\n{city}: {start} to {end}")

        for parameter in PARAMETERS:

            print(f"Fetching {parameter}...")

            df = fetch_daily_data(
                parameter=parameter,
                start_date=start,
                end_date=end,
                city=city
            )

            if not df.empty:
                df["city_name"] = city
                all_data.append(df)


# ==========================================
# COMBINE DATA
# ==========================================

if not all_data:
    raise ValueError("No air quality data was collected.")

df = pd.concat(all_data, ignore_index=True)

# Standardize dates
df["period_start"] = pd.to_datetime(df["period_start"])

# Remove duplicate station-day-pollutant records
df = df.drop_duplicates(
    subset=[
        "city_name",
        "station_id",
        "parameter_name",
        "period_start"
    ]
)

df = df.sort_values(
    by=["city_name", "station_id", "period_start", "parameter_name"]
).reset_index(drop=True)


# ==========================================
# DATASET SUMMARY
# ==========================================

print("\n" + "=" * 55)
print("AIR SCOPE - COMBINED DATASET SUMMARY")
print("=" * 55)

print("\nDataset shape:", df.shape)

print("\nRecords by city:")
print(df.groupby("city_name").size())

print("\nRecords by pollutant:")
print(df.groupby("parameter_name").size())

print("\nUnique stations by city:")
print(
    df.groupby("city_name")["station_id"].nunique()
)

print("\nDate range:")
print("Start:", df["period_start"].min())
print("End:", df["period_start"].max())


# ==========================================
# STATION SUMMARY
# ==========================================

print("\n" + "=" * 55)
print("STATION SUMMARY")
print("=" * 55)

station_summary = (
    df.groupby(["city_name", "station_id"])
    .agg(
        records=("period_start", "count"),
        first_record=("period_start", "min"),
        last_record=("period_start", "max")
    )
    .reset_index()
)

print(station_summary.to_string(index=False))


# ==========================================
# POLLUTANT DATA QUALITY
# ==========================================

print("\n" + "=" * 55)
print("DATA QUALITY SUMMARY")
print("=" * 55)

print("\nAverage hourly readings per city and pollutant:")

print(
    df.groupby(["city_name", "parameter_name"])["n"]
    .mean()
    .round(2)
)

print("\nRecords with fewer than 24 hourly readings:")

print(
    df[df["n"] < 24]
    .groupby(["city_name", "parameter_name"])
    .size()
)


# ==========================================
# MONTHLY RECORD SUMMARY
# ==========================================

df["year_month"] = df["period_start"].dt.to_period("M")

print("\n" + "=" * 55)
print("MONTHLY RECORD COUNTS")
print("=" * 55)

monthly_summary = (
    df.groupby(["city_name", "year_month", "parameter_name"])
    .size()
    .reset_index(name="records")
)

print(monthly_summary.to_string(index=False))


# ==========================================
# SAVE EXPANDED DATASET
# ==========================================

output_file = "data/maharashtra_air_quality_2024_2025.csv"

df = df.drop(columns=["year_month"])

df.to_csv(output_file, index=False)

print("\n" + "=" * 55)
print("DATASET SAVED SUCCESSFULLY!")
print("=" * 55)

print("File:", output_file)
print("Total records:", len(df))
print("Total cities:", df["city_name"].nunique())
print("Total stations:", df["station_id"].nunique())
