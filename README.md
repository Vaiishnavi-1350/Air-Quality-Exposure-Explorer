# AirScope – Air Quality Exposure Pattern Explorer

**Live demo:** https://vaiishnavi-1350.github.io/Air-Quality-Exposure-Explorer/frontend/

AirScope is a data analysis and interactive dashboard project that explores air-quality patterns across monitoring stations in **Mumbai and Pune, India**, using 2024 daily observations. It focuses on two pollutants — **PM2.5** and **PM10** — and brings together data validation, missing-data analysis, station comparisons, threshold-exceedance analysis, and weather context.

The project is designed to make air-quality data easier to inspect and compare while clearly communicating data-quality issues and analytical limitations.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Problem Statement](#problem-statement)
- [Objectives](#objectives)
- [Key Features](#key-features)
- [Data Sources](#data-sources)
- [Technology Stack](#technology-stack)
- [Data Processing Workflow](#data-processing-workflow)
- [Data Validation](#data-validation)
- [Missing-Data Methodology](#missing-data-methodology)
- [Threshold Analysis](#threshold-analysis)
- [Weather Integration](#weather-integration)
- [Dashboard Sections](#dashboard-sections)
- [Project Structure](#project-structure)
- [Run the Project Locally](#run-the-project-locally)
- [Key Data-Quality Results](#key-data-quality-results)
- [Limitations](#limitations)
- [Future Improvements](#future-improvements)

---

## Project Overview

Air-quality monitoring data can contain missing dates, inconsistent labels, invalid measurements, and different reporting patterns across stations. These issues can affect comparisons if they are not identified and handled carefully.

AirScope processes the prepared 2024 dataset, records validation issues, represents missing station-pollutant dates explicitly, and presents the results through an interactive web dashboard.

The dashboard includes pollution trends, station-level comparisons, weather analysis, data-quality summaries, and a dataset explorer.

## Problem Statement

A civic environment group combines air-quality readings from multiple monitoring stations with weather observations, station metadata, and calendar information. Stations may report at different intervals, and records may contain inconsistent units or invalid values.

The task is to build a data application that validates measurements, aligns observations, and compares pollutant patterns across stations and time periods. The application should also report missing intervals and threshold exceedances without making unsupported causal claims.

## Objectives

- Standardize pollutant names, units, dates, and station identifiers.
- Identify invalid measurements and duplicate records.
- Detect missing station-pollutant dates and report data completeness.
- Compare PM2.5 and PM10 levels across cities and monitoring stations.
- Explore daily, monthly, and seasonal pollution patterns.
- Calculate threshold-exceedance summaries using documented thresholds.
- Integrate weather observations using city-and-date matching.
- Present the prepared data through an interactive dashboard.
- Document assumptions, data sources, and limitations.

## Key Features

- Interactive dashboard with sidebar navigation.
- City, pollutant, station, and date filters for the main dashboard views.
- Daily, monthly, and seasonal pollution trend visualizations.
- Station-level comparison charts and summary tables.
- PM2.5 and PM10 threshold-exceedance analysis.
- Data-quality metrics and missing-record visualizations.
- Weather-pollution analysis using city-level weather context.
- Dataset exploration with search, sorting, and pagination.
- Separate status labels for observed, missing, and flagged records.

> **Filter behaviour:** The global filters update the main overview, pollution-trend, and station-analysis views. The Data Quality section represents the prepared dataset as a whole and does not change with those global filters. Weather Analysis and Dataset Explorer have their own controls. The monthly threshold analysis uses its own date-range scope.

## Data Sources

### Air-quality data

Air-quality observations and related station information were obtained through the **XKDR API**. The project uses a prepared 2024 dataset for Mumbai and Pune, focusing on PM2.5 and PM10.

The dashboard reads the prepared CSV files locally; it does not make a live API request every time a user opens the dashboard.

### Weather data

Weather observations were obtained from **Open-Meteo**. Weather records are matched to air-quality data using city and date.

Weather variables provide additional context for exploring patterns. They are city-level representative observations, not measurements collected at each individual air-quality station.

- XKDR: https://xkdr.org/
- Open-Meteo: https://open-meteo.com/

## Technology Stack

| Area | Tools / Technologies |
|---|---|
| Data collection | Python API client, XKDR API, Open-Meteo |
| Data processing | Python, Pandas |
| Frontend | HTML5, CSS3, JavaScript |
| Interactive charts | Plotly.js |
| CSV parsing in browser | PapaParse |
| Icons | Lucide |
| Development environment | Visual Studio Code |

## Data Processing Workflow

The project follows this general workflow:

1. **Collect data:** Retrieve air-quality observations and station information from the data source, and obtain weather observations.
2. **Prepare data:** Select the 2024 study period and the required cities and pollutants.
3. **Standardize fields:** Normalize dates, pollutant labels, units, station identifiers, and numeric columns.
4. **Validate observations:** Check required fields, numeric ranges, measurement consistency, observation counts, and duplicate combinations.
5. **Identify missing dates:** Build expected station-pollutant date sequences within each group's observed date range and identify dates without measurements.
6. **Analyze patterns:** Prepare city, station, monthly, seasonal, threshold, and weather-related summaries.
7. **Export dashboard data:** Save consolidated CSV files used by the frontend.
8. **Visualize results:** Load the prepared CSV files in the browser and display interactive charts and tables.

## Data Validation

The Python analysis checks the prepared observations for the following issues:

| Validation check | Description |
|---|---|
| Required columns | Checks that the expected input columns are available. |
| Dates | Converts dates to datetime values and retains valid records from 2024. |
| Pollutant names | Removes extra whitespace and standardizes pollutant labels. |
| Units | Removes extra whitespace and checks the expected unit, µg/m³. |
| Station identifiers | Converts station IDs to strings, removes whitespace, and checks for empty IDs. |
| Numeric values | Converts mean, minimum, maximum, and observation-count fields to numeric values. |
| Negative concentrations | Identifies negative concentration values for review. |
| Measurement consistency | Checks that minimum ≤ mean ≤ maximum. |
| Observation count | Checks that the count is a positive integer and does not exceed 24. |
| Duplicate records | Identifies duplicate city–station–pollutant–date combinations. |

Records with validation issues are flagged rather than silently treated as valid. The validation process does not mean that every flagged row is automatically deleted from the consolidated dataset. Ineligible records are excluded from the threshold analysis.

The dashboard dataset uses these status fields:

| Field | Meaning |
|---|---|
| `record_status` | Indicates whether a row represents an `observed` or `missing` record. |
| `validation_status` | Indicates `valid`, `flagged`, or `not_applicable`. |
| `validation_issues` | Describes the validation issue(s) identified for a record. |

## Missing-Data Methodology

Missing measurements are represented explicitly instead of being replaced with estimated or invented values.

The analysis:

1. Considers the 2024 calendar.
2. Groups records by city, station, and pollutant.
3. Finds the first and last observed dates for each group.
4. Generates the expected dates within that observed period.
5. Identifies dates for which no measurement is available.
6. Adds missing records with empty measurement values.
7. Calculates completeness and missing-record summaries.

**Important scope limitation:** Dates before a station-pollutant group's first observed date and after its last observed date are not included in that group's expected range. Therefore, the reported missing-record count does not represent every possible day in the full calendar year for every station.

No missing concentration values are imputed.

## Threshold Analysis

The project uses the following daily-mean thresholds in its exploratory analysis:

| Pollutant | Threshold |
|---|---:|
| PM2.5 | 60 µg/m³ |
| PM10 | 100 µg/m³ |

An exceedance is counted when the daily mean is **strictly greater than (`>`)** the configured threshold. Records with validation issues are excluded from this analysis.

These values are configured in the project's analysis code with reference to the Indian National Ambient Air Quality Standards (NAAQS) 24-hour values. The dashboard's threshold comparisons are intended for exploration and comparison; they should **not** be interpreted as a formal regulatory compliance assessment.

## Weather Integration

Weather observations are joined to the air-quality data using **city and date**.

The project uses the resulting weather context to explore relationships between weather variables and PM2.5/PM10 observations, including correlation analysis.

A correlation or visual association does not establish that one variable caused a change in another. Weather data is city-level representative context and should not be interpreted as station-specific weather measurement.

The weather join report recorded **zero unmatched records** for the prepared join used in the project.

## Dashboard Sections

| Section | Purpose |
|---|---|
| Overview | Presents headline dataset information and an at-a-glance view of pollution patterns. |
| Pollution Trends | Explores daily, monthly, and seasonal patterns, along with threshold analysis. |
| Station Analysis | Compares monitoring stations and presents station-level summaries. |
| Weather Analysis | Explores weather variables alongside air-quality observations. |
| Data Quality | Presents completeness, missing-record, and validation summaries for the prepared dataset. |
| Dataset Explorer | Allows users to inspect prepared records using its own search and filter controls. |

The main dashboard filters include city, pollutant, station, and date range. Some sections use independent controls so that their analysis scope remains clear.

## Project Structure

The project uses a Python analysis workflow and a static HTML/CSS/JavaScript dashboard. The main files and data assets include:

```text
Air-Quality-Exposure-Explorer/
│
├── index.html
├── style.css
├── app.js
│
├── src/
│   └── analyze_data.py
│
├── data/
│   ├── station_metadata.csv
│   └── air_quality_dashboard_2024.csv
│
└── assets/
```

Additional source files, reports, or generated datasets may be present in the working repository. Keep the CSV paths consistent with the paths referenced in `app.js`.

## Run the Project Locally

### 1. Clone the repository

```bash
git clone <your-github-repository-url>
cd Air-Quality-Exposure-Explorer
```

### 2. Open the project

Open the project folder in Visual Studio Code.

### 3. Start a local web server

Because the dashboard loads CSV files in the browser, run it through a local server rather than opening `index.html` directly with a `file://` URL.

If you use the VS Code **Live Server** extension:

1. Install the Live Server extension if it is not already installed.
2. Open `index.html`.
3. Right-click the file and select **Open with Live Server**.

The dashboard should open in your browser.

### 4. Run the Python analysis (optional)

If you want to rerun the data-processing workflow, use a Python environment with the required project dependencies installed, then run:

```bash
python src/analyze_data.py
```

The script and its input/output paths should be checked before running it. The browser dashboard uses the prepared CSV files in the `data/` directory.

## Key Data-Quality Results

The prepared project report records the following dataset-level results:

| Metric | Result |
|---|---:|
| Data completeness | 91.14% |
| Missing station-day records | 2,220 |
| Valid observations | 22,837 |
| Flagged observations | 5 |

These figures describe the prepared dataset and its stated missing-data methodology. They are not recalculated from the currently selected dashboard filters.

## Limitations

- The dashboard focuses on the prepared 2024 dataset for Mumbai and Pune; results should not be generalized to all locations or years.
- Missing dates outside each station-pollutant group's first and last observed dates are not counted.
- Missing concentration values are not imputed, so some analyses may have fewer usable observations.
- Weather observations are matched at city-and-date level and are not station-specific.
- Correlation analysis describes association and does not prove causation.
- Threshold comparisons are exploratory and are not a formal regulatory compliance assessment.
- The frontend depends on the prepared CSV files and a local or hosted web server to load them.
- Data availability and reporting frequency may vary across monitoring stations.

## Future Improvements

- Add automated data-refresh and reproducible data-download steps.
- Expand the analysis to additional cities, pollutants, and years when suitable data is available.
- Add more detailed hourly analysis if the source data supports consistent hourly observations.
- Improve documentation of API request parameters and data retrieval dates.
- Add automated tests for data validation and dashboard calculations.
- Complete cross-device testing and verify all dashboard filters and charts.
- Add deployment instructions after selecting a suitable hosting option.

---

## Acknowledgements

This project was developed as an academic data-analysis and visualization project. Thanks to the providers of the air-quality and weather data used in the analysis, and to the open-source tools that support the project.

---

**Author:** Vaishnavi Jadhav  
**Project:** AirScope – Air Quality Exposure Pattern Explorer  
**Academic Area:** B.Tech – Computer Science and Engineering (AI Analytics)
