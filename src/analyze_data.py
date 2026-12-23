import pandas as pd

# ==========================================
# AIRSCOPE - DATA ANALYSIS
# Dataset: Pune and Mumbai | 2024
# ==========================================

# Required columns
required_columns = [
    "station_id",
    "parameter_name",
    "unit",
    "period_start",
    "mean",
    "min",
    "max",
    "n",
    "city_name"
]

# Load expanded dataset
raw_df = pd.read_csv(
    "data/maharashtra_air_quality_2024_2025.csv"
)

# Check required columns before processing
missing_columns = [
    col for col in required_columns
    if col not in raw_df.columns
]

if missing_columns:
    raise SystemExit(
        f"Dataset is missing required columns: {missing_columns}"
    )

# Validate dates before filtering
raw_df["period_start"] = pd.to_datetime(
    raw_df["period_start"],
    errors="coerce"
)

# Count invalid dates in the original dataset
invalid_dates = raw_df["period_start"].isna()

# Identify valid dates outside 2024
outside_2024 = (
    raw_df["period_start"].notna() &
    (raw_df["period_start"].dt.year != 2024)
)

# Keep only valid 2024 records
df = raw_df.loc[
    raw_df["period_start"].notna() &
    (raw_df["period_start"].dt.year == 2024)
].copy()


# ==========================================
# PHASE 1 - DATA VALIDATION
# ==========================================

print("\n========== PHASE 1: DATA VALIDATION ==========")
# 1. Required columns
print("\n1. REQUIRED COLUMNS")
print("Missing columns:", missing_columns)
print("All required columns present:", len(missing_columns) == 0)

# 2. Standardize text fields
df["station_id"] = df["station_id"].astype("string").str.strip()
df["city_name"] = df["city_name"].astype("string").str.strip()

df["parameter_name"] = (
    df["parameter_name"]
    .astype("string")
    .str.strip()
    .str.upper()
)

df["unit"] = (
    df["unit"]
    .astype("string")
    .str.strip()
)

print("\n2. STANDARDIZATION")
print("Pollutants:", df["parameter_name"].unique())
print("Units:", df["unit"].unique())
print("Cities:", df["city_name"].unique())

# 3. Validate pollutant names and units
valid_pollutants = ["PM2.5", "PM10"]
valid_units = ["µg/m³"]

invalid_pollutants = ~df["parameter_name"].isin(valid_pollutants)
invalid_units = ~df["unit"].isin(valid_units)

print("\n3. POLLUTANT AND UNIT VALIDATION")
print("Invalid pollutant records:", invalid_pollutants.sum())
print("Invalid unit records:", invalid_units.sum())

# 4. Validate station identifiers
invalid_station_ids = (
    df["station_id"].isna() |
    df["station_id"].str.strip().eq("")
)

print("\n4. STATION ID VALIDATION")
print("Invalid station IDs:", invalid_station_ids.sum())

# 5. Validate dates

print("\n5. DATE VALIDATION")
print("Invalid dates in source dataset:", invalid_dates.sum())
print("Valid records outside 2024:", outside_2024.sum())
print("Invalid date records excluded:", invalid_dates.sum())

# 6. Validate numeric fields
numeric_columns = ["mean", "min", "max", "n"]

for col in numeric_columns:
    df[col] = pd.to_numeric(df[col], errors="coerce")

invalid_numeric = df[numeric_columns].isna().any(axis=1)

print("\n6. NUMERIC VALIDATION")
print("Records with invalid numeric values:", invalid_numeric.sum())

# 7. Check negative concentration components
negative_mean = df["mean"] < 0
negative_min = df["min"] < 0
negative_max = df["max"] < 0

negative_values = (
    negative_mean |
    negative_min |
    negative_max
)

print("\n7. CONCENTRATION VALIDATION")
print("Records with negative concentrations:", negative_values.sum())
print("Negative mean values:", negative_mean.sum())
print("Negative minimum values:", negative_min.sum())
print("Negative maximum values:", negative_max.sum())

# 8. Check min, mean and max consistency

tolerance = 1e-6

invalid_order_precise = (
    (df["min"] > df["mean"] + tolerance) |
    (df["mean"] > df["max"] + tolerance)
)

print("\n8. MIN/MEAN/MAX VALIDATION")

print(
    "Records with inconsistent min/mean/max:",
    invalid_order_precise.sum()
)

# Inspect problematic measurements
problem_columns = [
    "city_name",
    "station_id",
    "parameter_name",
    "period_start",
    "mean",
    "min",
    "max",
    "n"
]

print("\n========== NEGATIVE CONCENTRATION RECORDS ==========")
print(
    df.loc[
        negative_values,
        problem_columns
    ].to_string(index=False)
)
print("\n========== INCONSISTENT MIN/MEAN/MAX RECORDS ==========")

print(
    df.loc[
        invalid_order_precise,
        problem_columns
    ].to_string(index=False)
)
# 9. Validate observation count
invalid_n = (
    df["n"].isna() |
    (df["n"] <= 0) |
    (df["n"] > 24) |
    (df["n"] % 1 != 0)
)

print("\nRemaining violations with full precision:")

precision_columns = [
    "city_name",
    "station_id",
    "parameter_name",
    "period_start",
    "mean",
    "min",
    "max"
]

print(
    df.loc[
        invalid_order_precise,
        precision_columns
    ].to_string(index=False, float_format=lambda x: f"{x:.10f}")
)

print("\n8. DAILY AGGREGATE OBSERVATION COUNT")
print("Invalid observation counts:", invalid_n.sum())

# 10. Duplicate validation
duplicates = df.duplicated(
    subset=[
        "city_name",
        "station_id",
        "parameter_name",
        "period_start"
    ],
    keep=False
)

print("\n9. DUPLICATE VALIDATION")
print("Duplicate records:", duplicates.sum())

# 11. Final validation summary
validation_checks = {
    "Invalid pollutant names": invalid_pollutants.sum(),
    "Invalid units": invalid_units.sum(),
    "Invalid station IDs": invalid_station_ids.sum(),
    "Invalid dates": invalid_dates.sum(),
    "Dates outside 2024": outside_2024.sum(),
    "Invalid numeric values": invalid_numeric.sum(),
    "Negative concentrations": negative_values.sum(),
    "Invalid min/mean/max order": invalid_order_precise.sum(),
    "Invalid observation counts": invalid_n.sum(),
    "Duplicate records": duplicates.sum()
}

print("\n========== VALIDATION SUMMARY ==========")

for check, count in validation_checks.items():
    print(f"{check}: {count}")

print("\n========== PHASE 1 VALIDATION FINISHED ==========")

# Sort records
df = df.sort_values(
    ["city_name", "station_id", "period_start"]
)

# ==========================================
# 1. DATASET OVERVIEW
# ==========================================

print("\n========== DATASET OVERVIEW ==========")

print("Shape:", df.shape)

print("\nColumn names:")
print(df.columns.tolist())

print("\nCities:")
print(df["city_name"].value_counts())

print("\nPollutants:")
print(df["parameter_name"].value_counts())

print("\nUnique monitoring stations:")
print(
    df.groupby("city_name")["station_id"]
    .nunique()
)

print("\nDate range:")
print(df["period_start"].min())
print(df["period_start"].max())

print("\nMissing values:")
print(df.isnull().sum())

print("\nDuplicate station-day-pollutant records:")

print(
    df.duplicated(
        subset=[
            "city_name",
            "station_id",
            "parameter_name",
            "period_start"
        ]
    ).sum()
)

# ==========================================
# 2. STATISTICAL SUMMARY
# ==========================================

print("\n========== STATISTICAL SUMMARY ==========")

print(
    df.groupby(
        ["city_name", "parameter_name"]
    )["mean"]
    .describe()
    .round(2)
)

# ==========================================
# 3. STATION-WISE SUMMARY
# ==========================================

print("\n========== STATION-WISE SUMMARY ==========")

station_summary = (
    df.groupby(
        ["city_name", "station_id", "parameter_name"]
    )
    .agg(
        average_concentration=("mean", "mean"),
        minimum_concentration=("min", "min"),
        maximum_concentration=("max", "max"),
        daily_records=("mean", "count"),
        first_date=("period_start", "min"),
        last_date=("period_start", "max"),
        average_readings_per_day=("n", "mean")
    )
    .round(2)
)

print(station_summary)

# ==========================================
# 4. MONTHLY SUMMARY
# ==========================================

print("\n========== MONTHLY SUMMARY ==========")

df["month"] = df["period_start"].dt.month

monthly_summary = (
    df.groupby(
        ["city_name", "month", "parameter_name"]
    )["mean"]
    .mean()
    .round(2)
)

print(monthly_summary)

# ==========================================
# 5. DAILY AGGREGATE COMPLETENESS
# ==========================================

print("\n========== DAILY DATA COMPLETENESS ==========")

completeness = (
    df.groupby(
        ["city_name", "parameter_name"]
    )["n"]
    .agg(
        average_readings="mean",
        minimum_readings="min",
        maximum_readings="max",
        days_with_24_readings=lambda x: (x >= 24).sum(),
        days_below_24_readings=lambda x: (x < 24).sum()
    )
    .round(2)
)

print(completeness)

# ==========================================
# 6. STATION POLLUTANT AVAILABILITY
# ==========================================

print("\n========== STATION POLLUTANT AVAILABILITY ==========")

station_matrix = (
    df.pivot_table(
        index=["city_name", "station_id"],
        columns="parameter_name",
        values="mean",
        aggfunc="count",
        fill_value=0
    )
)

for pollutant in ["PM2.5", "PM10"]:
    if pollutant not in station_matrix.columns:
        station_matrix[pollutant] = 0

station_matrix["has_both_pollutants"] = (
    (station_matrix["PM2.5"] > 0)
    & (station_matrix["PM10"] > 0)
)

print(station_matrix)

print("\nStations with both PM2.5 and PM10:")
print(
    station_matrix["has_both_pollutants"]
    .groupby(level="city_name")
    .sum()
)

# ==========================================
# 7. MONTHLY STATION AVAILABILITY
# ==========================================

print("\n========== MONTHLY STATION AVAILABILITY ==========")

df["year_month"] = (
    df["period_start"].dt.to_period("M")
)

monthly_availability = (
    df.groupby(
        ["city_name", "year_month", "parameter_name"]
    )
    .agg(
        daily_records=("station_id", "size"),
        active_stations=("station_id", "nunique")
    )
)

print(monthly_availability)

# ==========================================
# 8. CITY-WISE COMPARISON
# ==========================================

print("\n========== CITY-WISE POLLUTION COMPARISON ==========")

city_comparison = (
    df.groupby(
        ["city_name", "parameter_name"]
    )["mean"]
    .mean()
    .unstack()
    .round(2)
)

print(city_comparison)
print(
    "\nNote: City averages are simple averages of available "
    "station-day records, not population-weighted exposure."
)
print("\n========== ANALYSIS COMPLETED ==========")
print("Analysis period: January–December 2024")
print("Cities: Pune and Mumbai")
print("Pollutants: PM2.5 and PM10")


# ==========================================
# PHASE 2 - MISSING DAILY INTERVAL ANALYSIS
# Dataset: 2024 only
# ==========================================

print("\n========== PHASE 2: MISSING DAILY INTERVAL ANALYSIS ==========")

# Generate all dates in 2024
all_dates = pd.date_range(
    start="2024-01-01",
    end="2024-12-31",
    freq="D"
)

# Store missing interval results
missing_results = []

# Analyze each station and pollutant separately
for (city, station, pollutant), group in df.groupby(
    ["city_name", "station_id", "parameter_name"]
):

    observed_dates = pd.DatetimeIndex(
        group["period_start"].dropna().unique()
    ).normalize()

    # Restrict expected dates to the station's observed period
    first_date = observed_dates.min()
    last_date = observed_dates.max()

    expected_dates = all_dates[
        (all_dates >= first_date) &
        (all_dates <= last_date)
    ]

    missing_dates = expected_dates.difference(
        observed_dates
    )

    expected_count = len(expected_dates)
    observed_count = len(observed_dates)
    missing_count = len(missing_dates)

    completeness = (
        observed_count / expected_count * 100
        if expected_count > 0 else 0
    )

    missing_results.append({
        "city_name": city,
        "station_id": station,
        "parameter_name": pollutant,
        "first_observed_date": first_date,
        "last_observed_date": last_date,
        "expected_days": expected_count,
        "observed_days": observed_count,
        "missing_days": missing_count,
        "completeness_percent": round(completeness, 2)
    })

# Convert results to DataFrame
missing_summary = pd.DataFrame(missing_results)

print("\n1. STATION-WISE MISSING DAILY RECORDS")
print(missing_summary.to_string(index=False))

# City-wise summary
print("\n2. CITY-WISE COMPLETENESS")

city_completeness = (
    missing_summary.groupby(
        ["city_name", "parameter_name"]
    )
    .agg(
        total_expected_days=("expected_days", "sum"),
        total_observed_days=("observed_days", "sum"),
        total_missing_days=("missing_days", "sum")
    )
)

city_completeness["completeness_percent"] = (
    city_completeness["total_observed_days"] /
    city_completeness["total_expected_days"] * 100
).round(2)

print(city_completeness)

# Overall summary
print("\n3. OVERALL MISSING INTERVAL SUMMARY")

total_expected = missing_summary["expected_days"].sum()
total_observed = missing_summary["observed_days"].sum()
total_missing = missing_summary["missing_days"].sum()

overall_completeness = (
    total_observed / total_expected * 100
    if total_expected > 0 else 0
)

print("Total expected station-days:", total_expected)
print("Total observed station-days:", total_observed)
print("Total missing station-days:", total_missing)
print("Overall completeness:", round(overall_completeness, 2), "%")

print("\n========== PHASE 2 INITIAL ANALYSIS COMPLETED ==========")


# ==========================================
# PHASE 4 - POLLUTION THRESHOLD EXCEEDANCE
# Dataset: Pune and Mumbai | 2024
# Reference: Indian NAAQS 2009
# ==========================================

print("\n========== PHASE 4: POLLUTION THRESHOLD EXCEEDANCE ==========")

# 1. Define 24-hour NAAQS reference thresholds
thresholds = {
    "PM2.5": 60.0,
    "PM10": 100.0
}

print("\n1. REFERENCE THRESHOLDS")

for pollutant, threshold in thresholds.items():
    print(f"{pollutant}: {threshold} µg/m³")

# 2. Select records suitable for threshold analysis
# Exclude invalid measurements and records flagged during validation.
# Negative minimum values are also excluded.

eligible_mask = (
    ~invalid_pollutants &
    ~invalid_units &
    ~invalid_station_ids &
    ~invalid_numeric &
    ~negative_values &
    ~invalid_order_precise &
    ~invalid_n &
    ~duplicates &
    df["city_name"].isin(["Mumbai", "Pune"]) &
    df["parameter_name"].isin(thresholds.keys())
)

phase4_df = df.loc[eligible_mask].copy()

# ==========================================
# PHASE 4.1 - DAILY POLLUTION SUMMARY
# ==========================================

print("\n========== 4.1 DAILY POLLUTION SUMMARY ==========")

# Average available station-day means for each city and date
daily_city_summary = (
    phase4_df.groupby(
        ["city_name", "period_start", "parameter_name"]
    )
    .agg(
        daily_city_average=("mean", "mean"),
        active_stations=("station_id", "nunique")
    )
    .reset_index()
)

print("\nDaily city pollution summary:")
print(daily_city_summary.head(10).to_string(index=False))

print("\nTotal daily city-pollutant summaries:")
print(len(daily_city_summary))


# ==========================================
# PHASE 4.2 - SEASONAL POLLUTION ANALYSIS
# ==========================================

print("\n========== 4.2 SEASONAL POLLUTION ANALYSIS ==========")

def assign_season(month):

    if month in [1, 2]:
        return "Winter"

    elif month in [3, 4, 5]:
        return "Pre-monsoon"

    elif month in [6, 7, 8, 9]:
        return "Monsoon"

    else:
        return "Post-monsoon"


phase4_df["season"] = (
    phase4_df["period_start"].dt.month
    .apply(assign_season)
)

seasonal_summary = (
    phase4_df.groupby(
        ["city_name", "parameter_name", "season"]
    )
    .agg(
        average_concentration=("mean", "mean"),
        maximum_concentration=("mean", "max"),
        available_station_day_records=("mean", "count"),
        active_stations=("station_id", "nunique")
    )
    .round(2)
)

print("\nSeasonal pollution summary:")
print(seasonal_summary.to_string())

# ==========================================
# PHASE 4.3 - WEATHER AND POLLUTION PATTERNS
# ==========================================

print("\n========== 4.3 WEATHER AND POLLUTION PATTERNS ==========")

weather_path = "data/air_quality_weather_2024.csv"

weather_pollution_df = pd.read_csv(
    weather_path,
    parse_dates=["date"]
)

# Keep only valid observed pollution records
weather_pollution_df = weather_pollution_df[
    (weather_pollution_df["record_status"] == "observed") &
    (weather_pollution_df["validation_status"] == "valid")
].copy()

# Calculate one daily pollution average per city and pollutant.
# This avoids repeating the same city-level weather record
# for every monitoring station during correlation analysis.

daily_pollution = (
    weather_pollution_df.groupby(
        ["city_name", "date", "pollutant"]
    )
    .agg(
        daily_pollution_mean=("mean", "mean"),
        active_stations=("station_id", "nunique")
    )
    .reset_index()
)

# Extract one weather record per city and date
weather_variables = [
    "temperature_2m_mean",
    "precipitation_sum",
    "relative_humidity_2m_mean",
    "wind_speed_10m_mean",
    "cloud_cover_mean"
]
weather_consistency = (
    weather_pollution_df
    .groupby(["city_name", "date"])[weather_variables]
    .nunique(dropna=False)
)

inconsistent_weather_dates = (
    weather_consistency > 1
).any(axis=1)

print(
    "City-date combinations with inconsistent weather values:",
    inconsistent_weather_dates.sum()
)
daily_weather = (
    weather_pollution_df[
        ["city_name", "date"] + weather_variables
    ]
    .drop_duplicates(
        subset=["city_name", "date"]
    )
)
repeated_city_dates = (
    weather_pollution_df.duplicated(
        subset=["city_name", "date"]
    ).sum()
)

print(
    "Repeated city-date rows in integrated dataset:",
    repeated_city_dates
)
# Join daily pollution with daily weather
weather_analysis_df = daily_pollution.merge(
    daily_weather,
    on=["city_name", "date"],
    how="left",
    validate="many_to_one"
)

print("\nWeather-pollution integrated analysis:")
print("Records:", len(weather_analysis_df))

print("\nMissing weather values:")
print(weather_analysis_df[weather_variables].isnull().sum())

# Calculate descriptive Pearson correlations
correlation_results = []

for (city, pollutant), group in weather_analysis_df.groupby(
    ["city_name", "pollutant"]
):

    for variable in weather_variables:

        valid_data = group[
            ["daily_pollution_mean", variable]
        ].dropna()

        correlation = (
            valid_data["daily_pollution_mean"]
            .corr(valid_data[variable])
            if len(valid_data) >= 2 else float("nan")
        )

        correlation_results.append({
            "city_name": city,
            "pollutant": pollutant,
            "weather_variable": variable,
            "valid_days": len(valid_data),
            "pearson_correlation": correlation
        })

correlation_summary = pd.DataFrame(
    correlation_results
)

correlation_summary["pearson_correlation"] = (
    correlation_summary["pearson_correlation"].round(3)
)

print("\nWeather-pollution correlation summary:")
print(correlation_summary.to_string(index=False))

print(
    "\nNote: Correlations describe associations only. "
    "They do not establish that weather causes changes "
    "in pollution levels."
)

print("\n2. THRESHOLD ANALYSIS DATA QUALITY")
print("Total 2024 records:", len(df))
print("Records included:", len(phase4_df))
print("Records excluded:", len(df) - len(phase4_df))

# 3. Assign the relevant threshold to each record
phase4_df["threshold"] = (
    phase4_df["parameter_name"].map(thresholds)
)

# 4. Identify daily threshold exceedances
# Exceedance means daily mean is GREATER than the threshold.

phase4_df["exceeds_threshold"] = (
    phase4_df["mean"] > phase4_df["threshold"]
)

# Identify records containing all 24 hourly readings
phase4_df["has_24_readings"] = (
    phase4_df["n"] == 24
)

phase4_df["exceeds_on_24_reading_day"] = (
    phase4_df["exceeds_threshold"] &
    phase4_df["has_24_readings"]
)

print("\n3. DAILY EXCEEDANCE OVERVIEW")

print(
    phase4_df[
        [
            "city_name",
            "station_id",
            "parameter_name",
            "period_start",
            "mean",
            "threshold",
            "n",
            "exceeds_threshold"
        ]
    ].head(10).to_string(index=False)
)

# 5. City-wise exceedance summary
print("\n4. CITY-WISE THRESHOLD EXCEEDANCE")

city_exceedance = (
    phase4_df.groupby(
        ["city_name", "parameter_name"]
    )
    .agg(
        available_daily_records=("mean", "size"),
        exceedance_days=("exceeds_threshold", "sum"),
        records_with_24_readings=("has_24_readings", "sum"),
        exceedances_on_24_reading_days=(
            "exceeds_on_24_reading_day", "sum"
        ),
        average_daily_mean=("mean", "mean"),
        maximum_daily_mean=("mean", "max")
    )
)

city_exceedance["exceedance_percent"] = (
    city_exceedance["exceedance_days"] /
    city_exceedance["available_daily_records"] * 100
).round(2)

print(city_exceedance.round(2))

# 6. Station-wise exceedance summary
print("\n5. STATION-WISE THRESHOLD EXCEEDANCE")

station_exceedance = (
    phase4_df.groupby(
        ["city_name", "station_id", "parameter_name"]
    )
    .agg(
        available_daily_records=("mean", "size"),
        exceedance_days=("exceeds_threshold", "sum"),
        average_daily_mean=("mean", "mean"),
        maximum_daily_mean=("mean", "max")
    )
)

station_exceedance["exceedance_percent"] = (
    station_exceedance["exceedance_days"] /
    station_exceedance["available_daily_records"] * 100
).round(2)

station_exceedance = station_exceedance.sort_values(
    "exceedance_days",
    ascending=False
).round(2)

print(station_exceedance.to_string())

# 7. Monthly exceedance summary
print("\n6. MONTHLY THRESHOLD EXCEEDANCE")

monthly_exceedance = (
    phase4_df.groupby(
        ["city_name", "month", "parameter_name"]
    )
    .agg(
        available_daily_records=("mean", "size"),
        exceedance_days=("exceeds_threshold", "sum")
    )
)

monthly_exceedance["exceedance_percent"] = (
    monthly_exceedance["exceedance_days"] /
    monthly_exceedance["available_daily_records"] * 100
).round(2)

print(monthly_exceedance)

# 8. Overall exceedance summary
print("\n7. OVERALL EXCEEDANCE SUMMARY")

total_daily_records = len(phase4_df)

total_exceedance_days = int(
    phase4_df["exceeds_threshold"].sum()
)

overall_exceedance_percent = (
    total_exceedance_days / total_daily_records * 100
    if total_daily_records > 0 else 0
)

print("Available daily records:", total_daily_records)
print("Threshold exceedance records:", total_exceedance_days)
print(
    "Overall exceedance percentage:",
    round(overall_exceedance_percent, 2), "%"
)

print("\n========== PHASE 4 ANALYSIS COMPLETED ==========")

print("Reference: Indian NAAQS 24-hour standards")
print("Analysis period: January–December 2024")
print("Cities: Pune and Mumbai")
print("Pollutants: PM2.5 and PM10")

print(
    "Note: These are exploratory threshold comparisons, "
    "not formal regulatory compliance assessments."
)

# ==========================================
# DASHBOARD DATA EXPORT
# Single consolidated CSV | 2024
# ==========================================

print("\n========== DASHBOARD DATA EXPORT ==========")

# 1. Prepare validation issue labels
validation_issue_masks = {
    "invalid_pollutant": invalid_pollutants,
    "invalid_unit": invalid_units,
    "invalid_station_id": invalid_station_ids,
    "invalid_numeric": invalid_numeric,
    "negative_concentration": negative_values,
    "inconsistent_min_mean_max": invalid_order_precise,
    "invalid_observation_count": invalid_n,
    "duplicate_record": duplicates
}

issue_frame = pd.DataFrame({
    name: mask.fillna(False)
    for name, mask in validation_issue_masks.items()
}, index=df.index)

validation_issues = issue_frame.apply(
    lambda row: "; ".join(
        row.index[row].tolist()
    ),
    axis=1
)

# 2. Prepare observed daily records
dashboard_observed = df.copy()

dashboard_observed["threshold"] = (
    dashboard_observed["parameter_name"].map(thresholds)
)

dashboard_observed["exceeds_threshold"] = pd.Series(
    pd.NA,
    index=dashboard_observed.index,
    dtype="boolean"
)

comparable = (
    dashboard_observed["mean"].notna() &
    dashboard_observed["threshold"].notna() &
    eligible_mask
)

dashboard_observed.loc[
    comparable, "exceeds_threshold"
] = (
    dashboard_observed.loc[comparable, "mean"] >
    dashboard_observed.loc[comparable, "threshold"]
)

dashboard_observed["has_24_readings"] = (
    dashboard_observed["n"].eq(24)
    .where(dashboard_observed["n"].notna(), pd.NA)
    .astype("boolean")
)

dashboard_observed["exceeds_on_24_reading_day"] = pd.Series(
    pd.NA,
    index=dashboard_observed.index,
    dtype="boolean"
)

known_24_reading_status = (
    dashboard_observed["exceeds_threshold"].notna() &
    dashboard_observed["has_24_readings"].notna()
)

dashboard_observed.loc[
    known_24_reading_status,
    "exceeds_on_24_reading_day"
] = (
    dashboard_observed.loc[
        known_24_reading_status, "exceeds_threshold"
    ] &
    dashboard_observed.loc[
        known_24_reading_status, "has_24_readings"
    ]
)

dashboard_observed["record_status"] = "observed"

dashboard_observed["validation_issues"] = validation_issues

dashboard_observed["validation_status"] = (
    dashboard_observed["validation_issues"]
    .apply(lambda x: "flagged" if x else "valid")
)

# 3. Generate missing daily records within observed periods
missing_dashboard_rows = []

for (city, station, pollutant), group in df.groupby(
    ["city_name", "station_id", "parameter_name"]
):

    observed_dates = pd.DatetimeIndex(
        group["period_start"].dt.normalize().unique()
    )

    first_date = observed_dates.min()
    last_date = observed_dates.max()

    expected_dates = all_dates[
        (all_dates >= first_date) &
        (all_dates <= last_date)
    ]

    missing_dates = expected_dates.difference(observed_dates)

    for missing_date in missing_dates:
        missing_dashboard_rows.append({
            "city_name": city,
            "station_id": station,
            "parameter_name": pollutant,
            "unit": group["unit"].iloc[0],
            "period_start": missing_date,
            "mean": pd.NA,
            "min": pd.NA,
            "max": pd.NA,
            "n": pd.NA,
            "threshold": thresholds.get(pollutant, pd.NA),
            "exceeds_threshold": pd.NA,
            "has_24_readings": pd.NA,
            "exceeds_on_24_reading_day": pd.NA,
            "record_status": "missing",
            "validation_status": "not_applicable",
            "validation_issues": ""
        })

missing_dashboard_df = pd.DataFrame(
    missing_dashboard_rows
)

# 4. Combine observed and missing records
dashboard_observed = dashboard_observed.rename(
    columns={"parameter_name": "pollutant"}
)

dashboard_observed["date"] = (
    dashboard_observed["period_start"].dt.normalize()
)

dashboard_missing = missing_dashboard_df.rename(
    columns={
        "parameter_name": "pollutant",
        "period_start": "date"
    }
)

dashboard_columns = [
    "date",
    "city_name",
    "station_id",
    "pollutant",
    "unit",
    "mean",
    "min",
    "max",
    "n",
    "threshold",
    "exceeds_threshold",
    "has_24_readings",
    "exceeds_on_24_reading_day",
    "record_status",
    "validation_status",
    "validation_issues"
]

dashboard_observed = dashboard_observed[dashboard_columns]
dashboard_missing = dashboard_missing[dashboard_columns]

dashboard_data = pd.DataFrame.from_records(
    dashboard_observed.to_dict("records") +
    dashboard_missing.to_dict("records")
)
# 5. Add useful date fields
dashboard_data["year"] = dashboard_data["date"].dt.year
dashboard_data["month"] = dashboard_data["date"].dt.month
dashboard_data["month_name"] = (
    dashboard_data["date"].dt.strftime("%B")
)

# 6. Export one CSV file
output_path = "data/air_quality_dashboard_2024.csv"

dashboard_data.to_csv(
    output_path,
    index=False,
    na_rep=""
)

print("\nDashboard CSV created successfully!")
print("File:", output_path)
print("Total rows:", len(dashboard_data))
print(
    "Observed records:",
    (dashboard_data["record_status"] == "observed").sum()
)
print(
    "Missing records:",
    (dashboard_data["record_status"] == "missing").sum()
)
print(
    "Flagged observed records:",
    (
        (dashboard_data["record_status"] == "observed") &
        (dashboard_data["validation_status"] == "flagged")
    ).sum()
)

print("\n========== DASHBOARD EXPORT COMPLETED ==========")
