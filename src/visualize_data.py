
import os
import pandas as pd
import matplotlib.pyplot as plt

# ==========================================
# 1. CONFIGURATION AND DATA LOADING
# ==========================================

AIR_FILE = "data/air_quality_dashboard_2024.csv"
WEATHER_FILE = "data/air_quality_weather_2024.csv"
OUTPUT_DIR = "assets"

os.makedirs(OUTPUT_DIR, exist_ok=True)

df = pd.read_csv(AIR_FILE)
weather_df = pd.read_csv(WEATHER_FILE)

df["date"] = pd.to_datetime(df["date"])
weather_df["date"] = pd.to_datetime(weather_df["date"])

# Convert boolean columns safely
def to_bool(series):
    return series.astype(str).str.strip().str.lower().eq("true")


for column in [
    "exceeds_threshold",
    "has_24_readings",
    "exceeds_on_24_reading_day"
]:
    df[column] = to_bool(df[column])

# Only valid observed measurements are used for pollution analysis.
valid_df = df[
    (df["record_status"] == "observed") &
    (df["validation_status"] == "valid")
].copy()

# Consistent colors
pollutant_colors = {
    "PM2.5": "tab:orange",
    "PM10": "tab:blue"
}

city_colors = {
    "Mumbai": "tab:blue",
    "Pune": "tab:orange"
}

cities = ["Mumbai", "Pune"]
pollutants = ["PM2.5", "PM10"]

months = list(range(1, 13))
month_labels = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
]

season_order = [
    "Winter",
    "Pre-monsoon",
    "Monsoon",
    "Post-monsoon"
]
def classify_season(month):
    if month in [1, 2]:
        return "Winter"
    elif month in [3, 4, 5]:
        return "Pre-monsoon"
    elif month in [6, 7, 8, 9]:
        return "Monsoon"
    return "Post-monsoon"


valid_df["month"] = valid_df["date"].dt.month
valid_df["season"] = valid_df["month"].map(classify_season)

study_period = "January - December 2024"

print("\n======================================")
print("AIRSCOPE - DATA VISUALIZATION")
print("======================================")
print("Total dataset rows:", len(df))
print("Valid observations:", len(valid_df))
print("Flagged observations:", (df["validation_status"] == "flagged").sum())
print("Missing records:", (df["record_status"] == "missing").sum())


# ==========================================
# 2. MONTHLY POLLUTION TRENDS
# ==========================================

monthly = (
    valid_df.groupby(
        ["city_name", "month", "pollutant"]
    )["mean"]
    .mean()
    .reset_index()
)

fig, axes = plt.subplots(2, 2, figsize=(14, 9))

for row, city in enumerate(cities):
    for col, pollutant in enumerate(pollutants):

        ax = axes[row, col]

        subset = monthly[
            (monthly["city_name"] == city) &
            (monthly["pollutant"] == pollutant)
        ].sort_values("month")

        ax.plot(
            subset["month"],
            subset["mean"],
            marker="o",
            linewidth=2,
            markersize=5,
            color=pollutant_colors[pollutant]
        )

        ax.set_title(f"{city} - {pollutant}", fontsize=11)
        ax.set_xlabel("Month")
        ax.set_ylabel("Concentration (µg/m³)")
        ax.set_xticks(months)
        ax.set_xticklabels(month_labels)
        ax.grid(alpha=0.25)

fig.suptitle(
    f"Monthly Pollution Trends - {study_period}",
    fontsize=15,
    fontweight="bold"
)

fig.tight_layout(rect=[0, 0, 1, 0.96])
fig.savefig(
    f"{OUTPUT_DIR}/monthly_pollution_trend_2024.png",
    dpi=300,
    bbox_inches="tight"
)
plt.close(fig)


# ==========================================
# 3. DAILY POLLUTION TRENDS
# ==========================================

daily = (
    valid_df.groupby(
        ["date", "city_name", "pollutant"]
    )["mean"]
    .mean()
    .reset_index()
)

fig, axes = plt.subplots(2, 2, figsize=(15, 9))

for row, city in enumerate(cities):
    for col, pollutant in enumerate(pollutants):

        ax = axes[row, col]

        subset = daily[
            (daily["city_name"] == city) &
            (daily["pollutant"] == pollutant)
        ].sort_values("date")

        # Create a complete calendar-day index.
        # Missing city-level dates remain NaN.
        daily_series = (
            subset.set_index("date")["mean"]
            .reindex(pd.date_range("2024-01-01", "2024-12-31"))
        )

        # Seven-calendar-day rolling average.
        rolling_average = daily_series.rolling(
            window=7,
            min_periods=3
        ).mean()

        ax.plot(
            daily_series.index,
            daily_series.values,
            linewidth=0.7,
            alpha=0.35,
            color=pollutant_colors[pollutant],
            label="Daily average"
        )

        ax.plot(
            rolling_average.index,
            rolling_average.values,
            linewidth=2,
            color="black",
            label="7-day rolling average"
        )

        ax.set_title(f"{city} - {pollutant}", fontsize=11)
        ax.set_xlabel("Date")
        ax.set_ylabel("Concentration (µg/m³)")
        ax.grid(alpha=0.25)
        ax.legend(fontsize=8)

fig.suptitle(
    "Daily Pollution Trends Across Cities - 2024",
    fontsize=15,
    fontweight="bold"
)

fig.tight_layout(rect=[0, 0, 1, 0.96])
fig.savefig(
    f"{OUTPUT_DIR}/daily_pollution_trend_2024.png",
    dpi=300,
    bbox_inches="tight"
)
plt.close(fig)


# ==========================================
# 4. STATION-WISE COMPARISON
# ==========================================

station_avg = (
    valid_df.groupby(
        ["city_name", "station_id", "pollutant"]
    )["mean"]
    .mean()
    .reset_index()
)

# Keep both cities in one PNG, but separate their panels.
fig, axes = plt.subplots(
    2, 2,
    figsize=(15, 16),
    gridspec_kw={"height_ratios": [3, 1.3]}
)

for row, city in enumerate(cities):
    city_data = station_avg[
        station_avg["city_name"] == city
    ]

    for col, pollutant in enumerate(pollutants):

        ax = axes[row, col]

        subset = city_data[
            city_data["pollutant"] == pollutant
        ].sort_values("mean")

        ax.barh(
            subset["station_id"],
            subset["mean"],
            color=pollutant_colors[pollutant],
            height=0.65
        )

        ax.set_title(
            f"{city} - {pollutant}",
            fontsize=11
        )

        ax.set_xlabel("Average concentration (µg/m³)")
        ax.set_ylabel("Monitoring station")
        ax.tick_params(axis="y", labelsize=8)
        ax.grid(axis="x", alpha=0.25)

fig.suptitle(
    "Station-wise Average Pollution Comparison - 2024",
    fontsize=15,
    fontweight="bold"
)

fig.tight_layout(rect=[0, 0, 1, 0.97])
fig.savefig(
    f"{OUTPUT_DIR}/station_comparison_2024.png",
    dpi=300,
    bbox_inches="tight"
)
plt.close(fig)


# ==========================================
# 5. SEASONAL POLLUTION COMPARISON
# ==========================================

seasonal = (
    valid_df.groupby(
        ["city_name", "season", "pollutant"]
    )["mean"]
    .mean()
    .reset_index()
)

seasonal["season"] = pd.Categorical(
    seasonal["season"],
    categories=season_order,
    ordered=True
)

seasonal = seasonal.sort_values("season")

fig, axes = plt.subplots(2, 2, figsize=(14, 9))

for row, city in enumerate(cities):
    for col, pollutant in enumerate(pollutants):

        ax = axes[row, col]

        subset = seasonal[
            (seasonal["city_name"] == city) &
            (seasonal["pollutant"] == pollutant)
        ]

        ax.bar(
            subset["season"].astype(str),
            subset["mean"],
            color=pollutant_colors[pollutant],
            width=0.65
        )

        ax.set_title(f"{city} - {pollutant}", fontsize=11)
        ax.set_ylabel("Average concentration (µg/m³)")
        ax.tick_params(axis="x", rotation=15)
        ax.grid(axis="y", alpha=0.25)

fig.suptitle(
    "Seasonal Pollution Comparison - 2024",
    fontsize=15,
    fontweight="bold"
)

fig.tight_layout(rect=[0, 0, 1, 0.96])
fig.savefig(
    f"{OUTPUT_DIR}/seasonal_pollution_comparison_2024.png",
    dpi=300,
    bbox_inches="tight"
)
plt.close(fig)


# ==========================================
# 6. NAAQS REFERENCE THRESHOLD EXCEEDANCES
# ==========================================

# These are exploratory comparisons, not formal compliance results.
# All valid observed daily aggregates are included in the first series.

monthly_exceedance = (
    valid_df.groupby(
        ["city_name", "pollutant", "month"]
    )["exceeds_threshold"]
    .mean()
    .mul(100)
    .reset_index(name="eligible_percentage")
)

# Separately calculate exceedance percentages for days
# that have exactly 24 readings.

complete_days = valid_df[
    valid_df["has_24_readings"]
].copy()

complete_exceedance = (
    complete_days.groupby(
        ["city_name", "pollutant", "month"]
    )["exceeds_on_24_reading_day"]
    .mean()
    .mul(100)
    .reset_index(name="24_reading_percentage")
)

exceedance = monthly_exceedance.merge(
    complete_exceedance,
    on=["city_name", "pollutant", "month"],
    how="left"
)

fig, axes = plt.subplots(2, 2, figsize=(14, 9))

for row, city in enumerate(cities):
    for col, pollutant in enumerate(pollutants):

        ax = axes[row, col]

        subset = exceedance[
            (exceedance["city_name"] == city) &
            (exceedance["pollutant"] == pollutant)
        ].sort_values("month")

        ax.plot(
            subset["month"],
            subset["eligible_percentage"],
            marker="o",
            markersize=4,
            linewidth=2,
            label="All eligible days"
        )

        ax.plot(
            subset["month"],
            subset["24_reading_percentage"],
            marker="s",
            markersize=4,
            linewidth=1.7,
            linestyle="--",
            label="Exactly 24 readings"
        )

        ax.set_title(f"{city} - {pollutant}", fontsize=11)
        ax.set_xlabel("Month")
        ax.set_ylabel("Exceedance (%)")
        ax.set_xticks(months)
        ax.set_xticklabels(month_labels)
        ax.set_ylim(0, 105)
        ax.grid(alpha=0.25)
        ax.legend(fontsize=8)

fig.suptitle(
    "Monthly NAAQS Reference Threshold Exceedances - 2024",
    fontsize=14,
    fontweight="bold"
)

fig.text(
    0.5, 0.01,
    "Exploratory comparison of daily aggregates; not a formal compliance assessment.",
    ha="center",
    fontsize=9
)

fig.tight_layout(rect=[0, 0.04, 1, 0.95])
fig.savefig(
    f"{OUTPUT_DIR}/threshold_exceedance_2024.png",
    dpi=300,
    bbox_inches="tight"
)
plt.close(fig)


# ==========================================
# 7. DATA COMPLETENESS
# ==========================================

coverage = (
    df.groupby(["city_name", "pollutant"])
    .agg(
        expected_records=("record_status", "size"),
        observed_records=(
            "record_status",
            lambda x: (x == "observed").sum()
        ),
        missing_records=(
            "record_status",
            lambda x: (x == "missing").sum()
        )
    )
    .reset_index()
)

coverage["completeness_percentage"] = (
    coverage["observed_records"] /
    coverage["expected_records"] * 100
)

coverage["missing_percentage"] = (
    coverage["missing_records"] /
    coverage["expected_records"] * 100
)

coverage = coverage.sort_values(
    ["city_name", "pollutant"]
)

fig, ax = plt.subplots(figsize=(11, 5))

labels = (
    coverage["city_name"] + " - " +
    coverage["pollutant"]
)

bars = ax.barh(
    labels,
    coverage["completeness_percentage"],
    color="tab:green",
    height=0.6
)

ax.set_title(
    "Station-Day Data Completeness - 2024",
    fontsize=14,
    fontweight="bold"
)

ax.set_xlabel("Observed records (%)")
ax.set_ylabel("City and pollutant")
ax.set_xlim(0, 105)
ax.grid(axis="x", alpha=0.25)

for bar, value in zip(
    bars,
    coverage["completeness_percentage"]
):
    ax.text(
        value + 0.7,
        bar.get_y() + bar.get_height() / 2,
        f"{value:.2f}%",
        va="center",
        fontsize=9
    )

fig.tight_layout()
fig.savefig(
    f"{OUTPUT_DIR}/data_completeness_2024.png",
    dpi=300,
    bbox_inches="tight"
)
plt.close(fig)


# ==========================================
# 8. WEATHER-POLLUTION CORRELATION
# ==========================================

weather_columns = [
    "temperature_2m_mean",
    "precipitation_sum",
    "relative_humidity_2m_mean",
    "wind_speed_10m_mean",
    "cloud_cover_mean"
]

weather_labels = [
    "Temperature",
    "Precipitation",
    "Relative humidity",
    "Wind speed",
    "Cloud cover"
]

# Weather is city-level. Keep one record per city and date.

weather_daily = (
    weather_df[
        ["city_name", "date"] + weather_columns
    ]
    .drop_duplicates(subset=["city_name", "date"])
    .reset_index(drop=True)
)

# Calculate city-level daily pollution averages.
pollution_daily = (
    valid_df.groupby(
        ["city_name", "date", "pollutant"]
    )["mean"]
    .mean()
    .reset_index()
)

weather_merged = pollution_daily.merge(
    weather_daily,
    on=["city_name", "date"],
    how="inner",
    validate="many_to_one"
)
print("\nWeather integration:")
print("Pollution daily records:", len(pollution_daily))
print("Integrated records:", len(weather_merged))
correlation_rows = []

for city in cities:
    for pollutant in pollutants:

        subset = weather_merged[
            (weather_merged["city_name"] == city) &
            (weather_merged["pollutant"] == pollutant)
        ]

        correlations = subset[
            ["mean"] + weather_columns
        ].corr(numeric_only=True)["mean"]

        row_data = {
            "group": f"{city} - {pollutant}",
            "valid_days": len(subset)
        }

        for column in weather_columns:
            row_data[column] = correlations[column]

        correlation_rows.append(row_data)

correlation_df = pd.DataFrame(correlation_rows)

correlation_matrix = correlation_df.set_index(
    "group"
)[weather_columns]

fig, ax = plt.subplots(figsize=(12, 6))

image = ax.imshow(
    correlation_matrix.values,
    cmap="coolwarm",
    vmin=-1,
    vmax=1,
    aspect="auto"
)

ax.set_xticks(range(len(weather_labels)))
ax.set_xticklabels(
    weather_labels,
    rotation=20,
    ha="right"
)

ax.set_yticks(range(len(correlation_matrix.index)))
ax.set_yticklabels(correlation_matrix.index)

ax.tick_params(axis="both", labelsize=10)

for i in range(len(correlation_matrix.index)):
    for j in range(len(weather_columns)):

        value = correlation_matrix.iloc[i, j]

        ax.text(
            j,
            i,
            f"{value:.2f}",
            ha="center",
            va="center",
            fontsize=10
        )

ax.set_title(
    "Weather and Pollution Correlation - 2024\n"
    "City-level daily associations (Pearson correlation)",
    fontsize=13,
    fontweight="bold"
)

colorbar = fig.colorbar(image, ax=ax)
colorbar.set_label("Pearson correlation coefficient")

fig.text(
    0.5, 0.02,
    "Weather uses representative city-level coordinates, not station-specific observations. "
    "Correlation does not establish causation.",
    ha="center",
    fontsize=8
)

fig.tight_layout(rect=[0, 0.07, 1, 1])
fig.savefig(
    f"{OUTPUT_DIR}/weather_pollution_correlation_2024.png",
    dpi=300,
    bbox_inches="tight"
)
plt.close(fig)


# ==========================================
# 9. EXPORT SUMMARY REPORTS
# ==========================================

monthly.to_csv(
    f"{OUTPUT_DIR}/monthly_pollution_summary_2024.csv",
    index=False
)

seasonal.to_csv(
    f"{OUTPUT_DIR}/seasonal_pollution_summary_2024.csv",
    index=False
)

coverage.to_csv(
    f"{OUTPUT_DIR}/data_completeness_summary_2024.csv",
    index=False
)

exceedance.to_csv(
    f"{OUTPUT_DIR}/monthly_exceedance_summary_2024.csv",
    index=False
)

correlation_df.to_csv(
    f"{OUTPUT_DIR}/weather_correlation_summary_2024.csv",
    index=False
)


# ==========================================
# 10. COMPLETION AND VERIFICATION
# ==========================================

chart_files = [
    "monthly_pollution_trend_2024.png",
    "daily_pollution_trend_2024.png",
    "station_comparison_2024.png",
    "seasonal_pollution_comparison_2024.png",
    "threshold_exceedance_2024.png",
    "data_completeness_2024.png",
    "weather_pollution_correlation_2024.png"
]

report_files = [
    "monthly_pollution_summary_2024.csv",
    "seasonal_pollution_summary_2024.csv",
    "data_completeness_summary_2024.csv",
    "monthly_exceedance_summary_2024.csv",
    "weather_correlation_summary_2024.csv"
]

print("\n======================================")
print("AIRSCOPE VISUALIZATION COMPLETED")
print("======================================")

print("\nGenerated charts:")

for index, filename in enumerate(chart_files, start=1):
    path = os.path.join(OUTPUT_DIR, filename)
    status = "OK" if os.path.exists(path) else "MISSING"
    print(f"{index}. {filename} - {status}")

print("\nGenerated summary reports:")

for index, filename in enumerate(report_files, start=1):
    path = os.path.join(OUTPUT_DIR, filename)
    status = "OK" if os.path.exists(path) else "MISSING"
    print(f"{index}. {filename} - {status}")

print("\nData completeness:")
print(coverage.to_string(index=False))

print("\nWeather correlations:")
print(correlation_df.round(3).to_string(index=False))

print("\nAll existing chart and report filenames have been reused.")
