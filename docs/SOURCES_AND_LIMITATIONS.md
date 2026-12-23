# Sources and Limitations

## 1. Project Overview

Air Quality Exposure Pattern Explorer is a data analysis and visualization project that examines air-quality patterns across monitoring stations in Pune and Mumbai.

The project combines air-quality measurements with historical weather observations to explore pollutant trends, station-level differences and threshold exceedances.

The workflow includes data collection, validation, standardization, missing-interval analysis, weather integration, pollution analysis and dashboard preparation.

The analysis focuses on PM2.5 and PM10 measurements for the year 2024.

## 2. Data Sources

### 2.1 Air-Quality Data — XKDR API

Air-quality measurements are collected using the XKDR Air Quality API.

- **API endpoint:** `https://airquality.xkdr.org/v1/measurements`
- **HTTP method:** GET
- **Authentication:** Bearer token
- **Authentication environment variable:** `XKDR_API_KEY`
- **Response format:** CSV
- **Aggregation:** Daily
- **Request timeout:** 60 seconds

The API request supports the following parameters:

| Parameter | Description |
|---|---|
| `city` | City for which measurements are requested |
| `parameter` | Pollutant parameter, such as PM2.5 or PM10 |
| `start` | Start date |
| `end` | End date |
| `agg` | Aggregation interval, configured as daily |
| `format` | Response format, configured as CSV |

The API response is read into a Pandas DataFrame. The `period_start` field is converted into a datetime value for subsequent processing.

The API key is stored in an environment file and is not hardcoded into the source code.

**Implementation:** `src/api_client.py`

### 2.2 Historical Weather Data — Open-Meteo

Historical weather observations are collected from the Open-Meteo Historical Weather API.

- **API endpoint:** `https://archive-api.open-meteo.com/v1/archive`
- **HTTP method:** GET
- **Study period:** 1 January 2024 to 31 December 2024
- **Cities:** Pune and Mumbai
- **Timezone:** Asia/Kolkata
- **Request timeout:** 60 seconds
- **Response format:** JSON

Representative city-centre coordinates are used:

| City | Latitude | Longitude |
|---|---:|---:|
| Pune | 18.5204 | 73.8567 |
| Mumbai | 19.0760 | 72.8777 |

Eight daily weather variables are retrieved:

1. Mean temperature
2. Maximum temperature
3. Minimum temperature
4. Total precipitation
5. Mean relative humidity
6. Mean wind speed
7. Maximum wind speed
8. Mean cloud cover

The configured units are:
- Temperature: °C
- Wind speed: km/h
- Precipitation: mm

Five weather variables are used in the Pearson correlation analysis: mean temperature, precipitation, mean relative humidity, mean wind speed and mean cloud cover.

**Implementation:** `src/weather_client.py`

## 3. Data Collection and ETL Workflow

The project follows a structured Extract, Transform and Load (ETL) workflow.

### 3.1 Extraction

1. Air-quality measurements are requested from the XKDR API.
2. Requests specify the city, pollutant, date range and daily aggregation.
3. Historical weather observations are retrieved from Open-Meteo for Pune and Mumbai.
4. API responses are converted into Pandas DataFrames.

### 3.2 Transformation

The collected data is processed through the following stages:

1. Required columns are checked.
2. The period_start field is converted into datetime format to support date filtering and subsequent analysis.
3. Pollutant names and station identifiers are standardized.
4. Units and numeric measurements are validated.
5. Invalid measurements and duplicate records are identified.
6. Missing daily intervals are generated for each station and pollutant within its observed date range.
7. Weather observations are matched with air-quality records using city name and calendar date.
8. Daily summaries, station comparisons and threshold-exceedance metrics are calculated.

### 3.3 Loading and Output

Processed datasets and analysis outputs are saved as CSV files for dashboard use.

Important output files include:

| File | Purpose |
|---|---|
| `data/weather_daily_2024.csv` | Daily weather observations |
| `data/air_quality_weather_2024.csv` | Air-quality records integrated with weather |
| `data/air_quality_dashboard_2024.csv` | Dashboard-ready air-quality dataset |

## 4. Data Validation and Standardization

The validation process is implemented in `src/analyze_data.py`.

The source dataset is checked for the required nine columns:

- `station_id`
- `parameter_name`
- `unit`
- `period_start`
- `mean`
- `min`
- `max`
- `n`
- `city_name`

The following validation rules are applied:

| Validation | Rule |
|---|---|
| Required columns | All nine required columns must exist |
| Dates | Convert period_start to datetime and retain records with valid dates within 2024. |
| Pollutant names | Remove surrounding whitespace and convert names to uppercase |
| Units | Remove surrounding whitespace and check for `µg/m³` |
| Station identifiers | Convert identifiers to strings, trim whitespace and identify empty values |
| Numeric fields | Convert `mean`, `min`, `max` and `n` to numeric values |
| Concentrations | Identify negative concentration values |
| Measurement consistency | Check that minimum ≤ mean ≤ maximum |
| Observation count | Require a positive integer no greater than 24 |
| Duplicate records | Identify duplicate city, station, pollutant and date combinations |

### Validation and Record Status

The validation process identifies records with potential data-quality problems.

Invalid records are not automatically deleted from the main DataFrame. Instead, validation issues are identified and recorded. Records that do not meet the eligibility criteria are excluded from threshold analysis.

The dashboard dataset distinguishes:

| Field | Meaning |
|---|---|
| `record_status` | Identifies observed or missing records |
| `validation_status` | Identifies valid, flagged or not-applicable records |
| `validation_issues` | Describes the validation problems identified |

This approach preserves visibility into data-quality issues rather than silently removing records.

## 5. Missing-Data Handling

Air-quality monitoring stations may not report measurements for every day.

The project identifies missing daily intervals using the following approach:

1. Generate the calendar dates for 2024.
2. Group observations by city, station and pollutant.
3. Identify the first and last observed dates for each group.
4. Generate the expected dates within that observed period.
5. Compare expected dates with available measurements.
6. Identify missing daily observations.
7. Calculate station-level and overall completeness.
8. Add missing records to the dashboard dataset with empty measurement values.

Missing measurements are represented explicitly. The project does not fill missing concentration values with invented measurements.

**Limitation:** The missing-interval analysis considers only the period between each station's first and last observed dates. Dates before the first observation or after the last observation are not counted as missing intervals.

## 6. Threshold Configuration and Exceedance Analysis

The project uses the following pollutant thresholds, as configured in the analysis code:

| Pollutant | Threshold | Unit |
|---|---:|---|
| PM2.5 | 60 | µg/m³ |
| PM10 | 100 | µg/m³ |

These values are based on the Indian National Ambient Air Quality Standards (NAAQS) 24-hour reference values.

An exceedance is recorded when the daily mean concentration is strictly greater than the configured threshold.

The comparison is:

- PM2.5: daily mean > 60 µg/m³
- PM10: daily mean > 100 µg/m³

Records that fail the threshold-analysis eligibility checks are excluded from exceedance calculations. These checks include pollutant and unit validity, station identification, numeric validity, concentration consistency, observation-count validity and duplicate detection.

The threshold analysis supports exploratory comparisons across cities, stations and months. It is not presented as a formal regulatory compliance assessment.

## 7. Weather Integration Methodology

Weather observations are integrated with air-quality records using a left join on:

- `city_name`
- `date`

The merge is validated as a many-to-one relationship because multiple air-quality records can correspond to one city-date weather observation.

The 2024 integration results are:

| Metric | Result |
|---|---:|
| Air-quality records | 25,062 |
| Integrated records | 25,062 |
| Matched weather records | 25,062 |
| Unmatched records | 0 |
| Unique city-date weather observations | 732 |
| Weather observations per city | 366 |

All eight retrieved weather variables were checked for missing values, and no missing values or duplicate city-date weather records were found in the integration output.

For correlation analysis, air-quality measurements are aggregated by city, date and pollutant. This produces 1,464 daily city-pollutant records across two cities, two pollutants and 366 days.

Pearson correlation is used to examine statistical associations between pollutant concentrations and selected weather variables.

**Important:** Correlation indicates statistical association and does not establish causation.

## 8. Project Limitations

The following limitations should be considered when interpreting the dashboard and analysis.

### 8.1 Study Period

The analysis is based on air-quality and weather observations from 2024. Results may not represent conditions in other years or current air quality.

### 8.2 Weather Location

Weather observations are collected using representative city-centre coordinates for Pune and Mumbai. They represent city-level weather conditions rather than measurements at individual air-quality monitoring stations.

### 8.3 Missing Measurements

Monitoring stations may have gaps in their observations. Missing intervals are identified within each station's observed date range, so gaps outside that range are not included in the completeness calculation.

### 8.4 Station Coverage

Stations may have different observation periods and measurement availability. Comparisons should therefore consider the coverage and completeness of the underlying records.

### 8.5 Threshold Interpretation

Threshold exceedances are used for exploratory comparison. They should not be interpreted as official regulatory compliance findings.

### 8.6 Correlation and Causation

Weather-pollution correlations describe statistical relationships only. They do not prove that a weather variable causes a change in pollutant concentration. Other factors, including traffic, industrial activity, local emissions and geographical conditions, are not fully accounted for in this analysis.

### 8.7 Spatial Exposure

The project compares monitoring-station measurements and city-level weather observations. It does not calculate population-weighted exposure or personal exposure levels.

### 8.8 External API Dependency

Data collection depends on external XKDR and Open-Meteo services. API availability, response quality and access conditions may affect future data collection.

### 8.9 Daily Aggregation Scope

The current implementation uses daily air-quality aggregation. Hourly pollution patterns are not included in the present analysis.

## 9. Reproducibility and Configuration

The main implementation files are:

| File | Responsibility |
|---|---|
| `src/api_client.py` | Retrieves air-quality measurements from XKDR |
| `src/weather_client.py` | Retrieves and integrates historical weather observations |
| `src/analyze_data.py` | Validates, standardizes and analyses the datasets |

The XKDR API key is supplied through the `XKDR_API_KEY` environment variable. It should not be committed to the public repository.

The thresholds, study period, city coordinates, API endpoints and selected weather variables are defined in the project source code.

---

**Documentation note:** This document describes the implemented workflow and its known limitations. Reported counts and results refer to the current 2024 project datasets.