
// ============================================
// AIRSCOPE - MAIN JAVASCRIPT
// ============================================

document.addEventListener("DOMContentLoaded", function () {

    if (window.lucide) {
    lucide.createIcons();
    }

    // ========================================
    // 1. GET HTML ELEMENTS
    // ========================================

    const navbar = document.querySelector(".navbar");
    const main = document.querySelector("main");
    const footer = document.querySelector(".footer");

    const dashboardPanel = document.getElementById("dashboardPanel");
    const openDashboard = document.getElementById("openDashboard");
    const backHome = document.getElementById("backHome");

    const sidebarToggle = document.getElementById("sidebarToggle");
    const sidebarLinks = document.querySelectorAll(".sidebar-link");

    const dashboardPageTitle =
        document.getElementById("dashboardPageTitle");

    const navLinks = document.getElementById("navLinks");
    const menuToggle = document.getElementById("menuToggle");


    // ========================================
    // 2. OPEN DASHBOARD
    // ========================================

    function showDashboard() {

        navbar.style.display = "none";
        main.style.display = "none";
        footer.style.display = "none";

        dashboardPanel.classList.add("active");
        // Resize charts after the dashboard becomes visible
        requestAnimationFrame(() => {

            requestAnimationFrame(() => {

                if (typeof Plotly !== "undefined") {

                    const trendChart = document.getElementById(
                        "overviewTrendChart"
                    );

                    const stationChart = document.getElementById(
                        "overviewStationChart"
                    );

                    if (trendChart && trendChart.data) {
                        Plotly.Plots.resize(trendChart);
                    }

                    if (stationChart && stationChart.data) {
                        Plotly.Plots.resize(stationChart);
                    }

                }

            });

        });

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    }

    // Open dashboard using the main CTA button

    if (openDashboard) {

        openDashboard.addEventListener("click", showDashboard);

    }

    // Open dashboard from navigation and hero links

    document.querySelectorAll('a[href="#dashboard"]').forEach(link => {

        link.addEventListener("click", function (event) {

            event.preventDefault();
            showDashboard();

        });

    });


    // ========================================
    // 3. BACK TO HOME
    // ========================================

    if (backHome) {

        backHome.addEventListener("click", function () {

            dashboardPanel.classList.remove("active");
            dashboardPanel.classList.remove("collapsed");

            navbar.style.display = "flex";
            main.style.display = "block";
            footer.style.display = "flex";

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        });

    }
    // ========================================
    // 4. SIDEBAR NAVIGATION
    // ========================================

    sidebarLinks.forEach(link => {

        link.addEventListener("click", function () {

            const selectedPage = this.dataset.page;

            // Remove active state from all links
            sidebarLinks.forEach(item => {
                item.classList.remove("active");
            });

            // Activate selected link
            this.classList.add("active");

            // Hide all dashboard pages
            document.querySelectorAll(".dashboard-page")
                .forEach(page => {
                    page.classList.remove("active");
                });

            // Show selected dashboard page
            const selectedSection =
                document.getElementById("page-" + selectedPage);

            if (selectedSection) {
                selectedSection.classList.add("active");
            }

            // Resize charts after the selected page becomes visible
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {

                    [
                        "monthlyTrendChart",
                        "dailyTrendChart",
                        "seasonalTrendChart",
                        "thresholdExceedanceChart",
                        "stationComparisonChart",
                        "stationRankingChart",
                        
                    ].forEach(id => {

                        const chart = document.getElementById(id);

                        if (chart && chart.data && typeof Plotly !== "undefined") {
                            Plotly.Plots.resize(chart);
                        }

                    });

                });
            });

            // Update dashboard heading
            const selectedText = this.textContent.trim();

            dashboardPageTitle.textContent = selectedText;

        });

    });
    // ========================================
    // 5. COLLAPSE / EXPAND SIDEBAR
    // ========================================

    if (sidebarToggle) {

        sidebarToggle.addEventListener("click", function () {

            dashboardPanel.classList.toggle("collapsed");

        });

    }


    // ========================================
    // 6. MOBILE NAVIGATION
    // ========================================

    if (menuToggle && navLinks) {

        menuToggle.addEventListener("click", function () {

            navLinks.classList.toggle("open");

        });

        // Close menu after selecting a navigation link

        navLinks.querySelectorAll("a").forEach(link => {

            link.addEventListener("click", function () {

                navLinks.classList.remove("open");

            });

        });

    }
    // ========================================
    // 7. DASHBOARD STATUS
    // ========================================

    const dashboardStatus =
        document.getElementById("dashboardStatus");

    if (dashboardStatus) {

        dashboardStatus.textContent =
            "Your dashboard interface is ready to explore.";

    }

    // ========================================
    // 8. LOAD DASHBOARD DATA
    // ========================================

    let dashboardData = [];
    // Store station IDs and their readable names
    
    const stationNameMap = new Map();
    const cityFilter = document.getElementById("cityFilter");
    const pollutantFilter = document.getElementById("pollutantFilter");
    const stationFilter = document.getElementById("stationFilter");
    const stationSelectButton =
    document.getElementById("stationSelectButton");

    const stationSelectLabel =
        document.getElementById("stationSelectLabel");

    const stationOptions =
        document.getElementById("stationOptions");

    const stationCheckboxList =
        document.getElementById("stationCheckboxList");

    const selectAllStations =
        document.getElementById("selectAllStations");
    const startDate = document.getElementById("startDate");
    const endDate = document.getElementById("endDate");
    const resetFilters = document.getElementById("resetFilters");


    // Load station metadata (Mumbai & Pune only) and the 2024 dashboard CSV
    function loadDashboardData() {

        if (!window.Papa) {
            console.error("PapaParse library is not loaded.");
            return;
        }

        Papa.parse("../data/station_metadata.csv", {

            download: true,
            header: true,
            skipEmptyLines: true,

            complete: function (metaResults) {

                stationNameMap.clear();

                metaResults.data.forEach(row => {
                    const city = String(row.city_name || "").trim();
                    const id = String(row.station_id || "").trim();
                    const name = String(row.station_name || "").trim();
                    // Load all available station names into the mapping.
                // The dropdown itself will only display stations present
                // in the Mumbai and Pune dashboard dataset.
                if (id && name) {
                    stationNameMap.set(id, name);
}
                });

                console.log(
                    "Loaded Mumbai & Pune station metadata:",
                    stationNameMap.size,
                    "stations"
                );

                // Now load the main 2024 air quality dataset
                Papa.parse("../data/air_quality_dashboard_2024.csv", {

                    download: true,
                    header: true,
                    dynamicTyping: true,
                    skipEmptyLines: true,

                    complete: function (results) {

                        // Keep only records whose station_id exists in the filtered Mumbai & Pune map
                        dashboardData = results.data.filter(row => {

                            const city = String(row.city_name || "")
                                .trim()
                                .toLowerCase();

                            return city === "mumbai" || city === "pune";

                        });


                        console.log(
                            "AirScope dataset loaded:",
                            dashboardData.length,
                            "records"
                        );
                        console.log("Total dashboard records loaded:", dashboardData.length);

                        console.log(
                            "Unique stations loaded:",
                            new Set(dashboardData.map(row => row.station_id)).size
                        );

                        console.log(
                            "Stations without metadata:",
                            [...new Set(dashboardData.map(row => String(row.station_id || "").trim()))]
                                .filter(id => id && !stationNameMap.has(id))
                        );
                                                updateOverviewCards();
                        populateStationFilter();
                        applyDashboardFilters();

                        renderQualityCompletenessChart();
                        renderMissingDataCharts();
                        renderWeatherCorrelationHeatmap();

                        if (dashboardStatus) {
                            dashboardStatus.textContent =
                                "2024 air quality dataset loaded successfully.";
                        }

                    },

                    error: function (error) {

                        console.error("CSV loading failed:", error);

                        if (dashboardStatus) {
                            dashboardStatus.textContent =
                                "Unable to load dashboard data. Check the local server.";
                        }

                    }

                });

            },

            error: function (error) {
                console.error("Station metadata loading failed:", error);
            }

        });

    }

    // ========================================
    // 9. UPDATE OVERVIEW CARDS
    // ========================================

    
function updateOverviewCards() {

    // Count every row, including observed, missing and flagged records
    const totalRecords = dashboardData.length;

    // Count unique stations from the complete dataset
    const stations = new Set(
        dashboardData.map(row =>
            String(row.station_id || "").trim()
        ).filter(Boolean)
    );

    const pollutants = new Set(
        dashboardData.map(row => row.pollutant).filter(Boolean)
    );

    const dates = new Set(
        dashboardData.map(row => row.date).filter(Boolean)
    );

    const observedData = dashboardData.filter(
        row => row.record_status === "observed"
    );

    const validData = observedData.filter(
        row => row.validation_status === "valid"
    );

    const cards = {
        overviewTotalRecords: totalRecords,
        overviewStationCount: stations.size,
        overviewPollutantCount: pollutants.size,
        overviewStudyDays: dates.size,

        landingStationCount: stations.size,
        landingPollutantCount: pollutants.size,
        landingStudyDays: dates.size,
        landingRecordCount: totalRecords
    };

    Object.entries(cards).forEach(([id, value]) => {

        const element = document.getElementById(id);

        if (element) {
            element.textContent = value.toLocaleString("en-IN");
        }

    });

    console.log("Overall AirScope statistics:", {
        totalRecords: totalRecords,
        observedRecords: observedData.length,
        validRecords: validData.length,
        missingRecords: dashboardData.filter(
            row => row.record_status === "missing"
        ).length,
        flaggedRecords: observedData.length - validData.length,
        stations: stations.size,
        pollutants: pollutants.size,
        studyDays: dates.size
    });

}
function updateFilteredOverviewCards(filteredData) {

    const totalRecords = filteredData.length;

    const stations = new Set(
        filteredData.map(row => row.station_id)
    );

    const pollutants = new Set(
        filteredData.map(row => row.pollutant)
    );

    const dates = new Set(
        filteredData.map(row => row.date)
    );

    // Update numerical values
    const cards = {
        overviewTotalRecords: totalRecords,
        overviewStationCount: stations.size,
        overviewPollutantCount: pollutants.size,
        overviewStudyDays: dates.size
    };

    Object.entries(cards).forEach(([id, value]) => {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = value.toLocaleString("en-IN");
        }
    });

    // Update descriptions safely
        const recordsDescription = document.getElementById(
            "overviewRecordsDescription"
        );

        const stationDescription = document.getElementById(
            "overviewStationDescription"
        );

        const studyDescription = document.getElementById(
            "overviewStudyDescription"
        );

        if (recordsDescription) {

            const selectedCity = cityFilter?.value || "All";
            const selectedPollutant = pollutantFilter?.value || "All";
            const selectedStations = getSelectedStations();

            // City description
            const cityLabel = selectedCity === "All"
                ? "All Cities"
                : selectedCity;

            // Pollutant description
            const pollutantLabel = selectedPollutant === "All"
                ? "All Pollutants"
                : selectedPollutant;

            // Station description
            const stationLabel = selectedStations.length === 0
                ? "All Stations"
                : selectedStations.length === 1
                    ? "1 Selected Station"
                    : `${selectedStations.length} Selected Stations`;

            // Date range description
            const fromDate = startDate?.value || "2024-01-01";
            const toDate = endDate?.value || "2024-12-31";

            const formatDate = (date) => {
                return new Date(date + "T00:00:00").toLocaleDateString(
                    "en-IN",
                    {
                        day: "2-digit",
                        month: "short",
                        year: "numeric"
                    }
                );
            };

            const dateLabel =
                `${formatDate(fromDate)} – ${formatDate(toDate)}`;

            // Display the active filter selection
            recordsDescription.textContent =
                totalRecords === 0
                    ? "No records match the selected filters"
                    : `${cityLabel} · ${pollutantLabel} · ${stationLabel} · ${dateLabel}`;
        }

        if (stationDescription) {
            stationDescription.textContent =
                stations.size === 0
                    ? "No matching stations"
                    : "Stations in selected results";
        }

        if (studyDescription) {
            studyDescription.textContent =
                dates.size === 0
                    ? "No matching dates"
                    : "Calendar days in selected results";
        }

    // Update pollutant badges
    const pm25Badge = document.getElementById("overviewPM25Badge");
    const pm10Badge = document.getElementById("overviewPM10Badge");

    if (pm25Badge) {
        pm25Badge.style.display =
            pollutants.has("PM2.5") ? "inline-flex" : "none";
    }

    if (pm10Badge) {
        pm10Badge.style.display =
            pollutants.has("PM10") ? "inline-flex" : "none";
    }

}

// ========================================
// 10. POPULATE MULTI-STATION FILTER
// ========================================

function populateStationFilter() {

    if (!stationCheckboxList) return;

    const selectedCity = cityFilter?.value || "All";

    const filteredStations = dashboardData.filter(row => {

        const city = String(row.city_name || "").trim();

        // Include Mumbai, Pune and Pimpri-Chinchwad
        const isAllowedCity = [
            "Mumbai",
            "Pune",
            "Pimpri-Chinchwad"
        ].includes(city);

        return isAllowedCity &&
            (selectedCity === "All" || city === selectedCity);
    });

    // Get unique station IDs and sort by readable station name
    const stations = [...new Set(
        filteredStations.map(row =>
            String(row.station_id || "").trim()
        )
    )]
        .filter(Boolean)
        .sort((a, b) =>
            (stationNameMap.get(a) || a).localeCompare(
                stationNameMap.get(b) || b
            )
        );

    stationCheckboxList.innerHTML = "";

    stations.forEach(station => {

        const stationName = stationNameMap.get(station) || station;

        const label = document.createElement("label");
        label.className = "station-option";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "station-checkbox";
        checkbox.value = station;

        const text = document.createElement("span");
        text.textContent = stationName;

        label.appendChild(checkbox);
        label.appendChild(text);

        stationCheckboxList.appendChild(label);

    });

    // Default selection: All Stations
    if (selectAllStations) {
        selectAllStations.checked = true;
    }

    updateStationSelectLabel();

}

// Return selected station IDs.
// An empty array represents All Stations.
function getSelectedStations() {

    if (selectAllStations?.checked) {
        return [];
    }

    return [
        ...document.querySelectorAll(
            "#stationCheckboxList .station-checkbox:checked"
        )
    ].map(checkbox => checkbox.value);

}


// Update the dropdown button label
function updateStationSelectLabel() {

    if (!stationSelectLabel) return;

    const selectedStations = getSelectedStations();

    if (selectedStations.length === 0) {

        stationSelectLabel.textContent = "All Stations";

    } else if (selectedStations.length === 1) {

        const stationId = selectedStations[0];

        stationSelectLabel.textContent =
            stationNameMap.get(stationId) || stationId;

    } else {

        stationSelectLabel.textContent =
            `${selectedStations.length} Stations Selected`;

    }

}


    // ========================================
    // 10A. OVERVIEW POLLUTION TREND CHART
    // ========================================

function renderOverviewTrendChart(filteredData) {
    const chartElement = document.getElementById("overviewTrendChart");
    if (!chartElement) return;

    if (typeof Plotly === "undefined") {
        chartElement.innerHTML = '<p class="chart-placeholder">Chart library could not be loaded.</p>';
        return;
    }

    if (!filteredData || filteredData.length === 0) {
        chartElement.innerHTML = '<p class="chart-placeholder">No valid observations available for the selected filters.</p>';
        return;
    }

    const combinations = new Map();

    filteredData.forEach(row => {
        const city = row.city_name || "Unknown";
        const pollutant = row.pollutant;
        const key = `${city}_${pollutant}`;

        if (!combinations.has(key)) {
            combinations.set(key, { city, pollutant, records: [] });
        }

        combinations.get(key).records.push(row);
    });

    // Calculate 7-day rolling average
    function getRollingAverage(values, windowSize = 7) {
        return values.map((_, idx) => {
            const start = Math.max(0, idx - Math.floor(windowSize / 2));
            const end = Math.min(values.length, idx + Math.ceil(windowSize / 2));
            const slice = values.slice(start, end);

            return slice.reduce((a, b) => a + b, 0) / slice.length;
        });
    }

    // Consistent four-colour mapping
    const colorMap = {
        "Mumbai - PM10": "#1D4ED8",
        "Pune - PM10": "#0D9488",
        "Mumbai - PM2.5": "#EA580C",
        "Pune - PM2.5": "#9333EA"
    };

    // Keep PM2.5 first, followed by PM10
    const orderedKeys = [
        "Mumbai_PM2.5",
        "Pune_PM2.5",
        "Mumbai_PM10",
        "Pune_PM10"
    ];

    const sortedGroups = orderedKeys
    .map(key => combinations.get(key))
    .filter(group => group !== undefined);

    const traces = sortedGroups.map(group => {
        const dailyGroups = new Map();

        group.records.forEach(row => {
            const date = row.date;
            const value = Number(row.mean);

            if (!date || !Number.isFinite(value)) return;

            if (!dailyGroups.has(date)) {
                dailyGroups.set(date, []);
            }

            dailyGroups.get(date).push(value);
        });

        const dates = [...dailyGroups.keys()].sort();

        const rawAverages = dates.map(date => {
            const values = dailyGroups.get(date);

            return values.reduce((sum, v) => sum + v, 0) / values.length;
        });

        // Smooth full-year data; retain raw values for shorter ranges
        const yValues = dates.length > 60
            ? getRollingAverage(rawAverages, 7)
            : rawAverages;

        const traceName = `${group.city} - ${group.pollutant}`;

        return {
            x: dates,
            y: yValues,
            type: "scatter",
            mode: "lines",
            name: traceName,
            line: {
                color: colorMap[traceName] || "#64748B",
                width: 2.3,
                dash: group.city === "Mumbai" ? "solid" : "dot"
            },
            connectgaps: false,
            hovertemplate:
                "%{x}<br>" +
                traceName +
                ": %{y:.1f} µg/m³<extra></extra>"
        };
    });    
    
    const layout = {
        autosize: true,

        margin: { t: 85, r: 25, b: 55, l: 65 },

        paper_bgcolor: "rgba(0,0,0,0)",
        plot_bgcolor: "rgba(0,0,0,0)",

        font: {
            family: "DM Sans, sans-serif",
            color: "#52616B"
        },

        xaxis: {
            title: "Date",
            type: "date",
            showgrid: false,
            tickformat: "%b %Y"
        },

        yaxis: {
            title: "Average concentration (µg/m³)",
            rangemode: "tozero",
            gridcolor: "#E8EEF0",
            showline: true,
            linecolor: "#B8C7CC",
            linewidth: 1,
            ticks: "outside",
            tickcolor: "#B8C7CC"
        },

        // Four colour-coded legends at the top
        legend: {
            orientation: "h",
            x: 0.5,
            xanchor: "center",
            y: 1.16,
            yanchor: "bottom",
            font: { size: 11 },
            bgcolor: "rgba(255,255,255,0)"
        },

        // No additional filter buttons
        hovermode: "x unified"
    };

    // Clear the HTML placeholder
    chartElement.innerHTML = "";

    // Render the pollution trend chart
    Plotly.newPlot(
        chartElement,
        traces,
        layout,
        {
            responsive: true,
            displayModeBar: false
        }
    );

}

    // ========================================
    // 10B. OVERVIEW STATION COMPARISON - DOT PLOT
    // ========================================

    function renderOverviewStationChart(filteredData) {

        const chartElement = document.getElementById(
            "overviewStationChart"
        );

        if (!chartElement) return;

        if (typeof Plotly === "undefined") {
            chartElement.innerHTML =
                '<p class="chart-placeholder">Chart library could not be loaded.</p>';
            return;
        }

        if (!filteredData || filteredData.length === 0) {
            chartElement.innerHTML =
                '<p class="chart-placeholder">No valid observations available.</p>';
            return;
        }

        // Consistent four-colour mapping
        const colorMap = {
            "Mumbai - PM10": "#1D4ED8",
            "Pune - PM10": "#0D9488",
            "Mumbai - PM2.5": "#EA580C",
            "Pune - PM2.5": "#9333EA"
        };

        // Group observations by station, city and pollutant
        const stationGroups = new Map();

        filteredData.forEach(row => {

            const stationId = row.station_id;
            const city = row.city_name;
            const pollutant = row.pollutant;
            const value = Number(row.mean);

            if (
                !stationId ||
                !city ||
                !["PM10", "PM2.5"].includes(pollutant) ||
                !Number.isFinite(value)
            ) {
                return;
            }

            const stationKey = `${stationId}_${city}`;
            const key = `${stationKey}_${pollutant}`;

            if (!stationGroups.has(key)) {
                stationGroups.set(key, {
                    stationId,
                    stationKey,
                    city,
                    pollutant,
                    total: 0,
                    count: 0,
                    stationName:
                        stationNameMap.get(stationId) || stationId
                });
            }

            const group = stationGroups.get(key);

            group.total += value;
            group.count++;

        });

        // Calculate average concentration per station and pollutant
        const averages = [...stationGroups.values()].map(group => ({
            ...group,
            average: group.total / group.count
        }));

        if (averages.length === 0) {
            chartElement.innerHTML =
                '<p class="chart-placeholder">No valid station data available.</p>';
            return;
        }
        
        // Rank stations separately for each city and pollutant
        const cityPollutants = [
            ...new Set(
                averages.map(item => `${item.city}_${item.pollutant}`)
            )
        ];

        const stationRanks = new Map();

        cityPollutants.forEach(key => {

            const [city, pollutant] = key.split("_");

            const ranked = averages
                .filter(item =>
                    item.city === city &&
                    item.pollutant === pollutant
                )
                .sort((a, b) => b.average - a.average);

            ranked.forEach((item, index) => {

                if (!stationRanks.has(item.stationKey)) {
                    stationRanks.set(item.stationKey, {
                        rank: 0,
                        stationId: item.stationId,
                        city: item.city,
                        stationName: item.stationName
                    });
                }

                stationRanks.get(item.stationKey).rank += index + 1;

            });

        });

        // Select the top 4 stations from each city
        const selectedStations = ["Mumbai", "Pune"].flatMap(city => {

            return [...stationRanks.entries()]
                .filter(([, details]) => details.city === city)
                .sort((a, b) => a[1].rank - b[1].rank)
                .slice(0, 4)
                .map(([stationKey, details]) => ({
                    stationKey,
                    ...details
                }));

        });

        // Create readable station labels
        const stationLabels = new Map();

        selectedStations.forEach(item => {

            const shortName = item.stationName
                .replace(/,\s*(Mumbai|Pune|Pimpri-Chinchwad)\s*-\s*.*$/i, "")
                .replace(/\s*-\s*(Mumbai|Pune|Pimpri-Chinchwad)$/i, "");

            stationLabels.set(
                item.stationKey,
                `${shortName} (${item.city})`
            );

        });

        const sortedLabels = selectedStations.map(
            item => stationLabels.get(item.stationKey)
        );

        // Four city-pollutant dot traces
        const traceOrder = [
            { city: "Mumbai", pollutant: "PM2.5" },
            { city: "Pune", pollutant: "PM2.5" },
            { city: "Mumbai", pollutant: "PM10" },
            { city: "Pune", pollutant: "PM10" }
        ];

        const traces = traceOrder.map(combination => {

            const traceName =
                `${combination.city} - ${combination.pollutant}`;

            const matchingResults = averages.filter(item =>
                item.city === combination.city &&
                item.pollutant === combination.pollutant &&
                stationLabels.has(item.stationKey)
            );

            return {

                x: matchingResults.map(item => item.average),

                y: matchingResults.map(item =>
                    stationLabels.get(item.stationKey)
                ),

                type: "scatter",
                mode: "markers",
                name: traceName,

                marker: {
                    color: colorMap[traceName],
                    size: 11,
                    opacity: 0.9,
                    line: {
                        color: "#FFFFFF",
                        width: 1.2
                    }
                },

                customdata: matchingResults.map(item => [
                    item.stationName,
                    item.city,
                    item.pollutant,
                    item.count
                ]),

                hovertemplate:
                    "<b>%{customdata[0]}</b><br>" +
                    "City: %{customdata[1]}<br>" +
                    "Pollutant: %{customdata[2]}<br>" +
                    "Average: %{x:.1f} µg/m³<br>" +
                    "Observations: %{customdata[3]}" +
                    "<extra></extra>"

            };

        });

        const layout = {

            autosize: true,

            height: Math.max(420, sortedLabels.length * 45 + 150),

            margin: {
                t: 95,
                r: 25,
                b: 65,
                l: 145
            },

            paper_bgcolor: "rgba(0,0,0,0)",
            plot_bgcolor: "rgba(0,0,0,0)",

            font: {
                family: "DM Sans, sans-serif",
                color: "#52616B",
                size: 11
            },

            xaxis: {
                title: "Average concentration (µg/m³)",
                rangemode: "tozero",
                gridcolor: "#E8EEF0",
                zeroline: false
            },

            yaxis: {
                title: "Monitoring station",
                categoryorder: "array",
                categoryarray: sortedLabels,
                autorange: "reversed",
                automargin: true,
                showline: true,
                linecolor: "#B8C7CC",
                linewidth: 1,
                ticks: "outside",
                tickcolor: "#B8C7CC"
            },

            legend: {
                orientation: "h",
                x: 0.5,
                xanchor: "center",
                y: 1.12,
                yanchor: "bottom",
                font: {
                    size: 10
                }
            },

            hovermode: "closest"

        };

        chartElement.innerHTML = "";

        Plotly.newPlot(
            chartElement,
            traces,
            layout,
            {
                responsive: true,
                displayModeBar: false
            }
        );

    }
    

// ========================================
// 10C. COMMON POLLUTION CHART RENDERER
// ========================================

function renderPollutionChart(
    chartId,
    filteredData,
    chartType
) {

    const chartElement = document.getElementById(chartId);

    if (!chartElement) return;

    if (typeof Plotly === "undefined") {
        chartElement.innerHTML =
            '<p class="chart-placeholder">Chart library could not be loaded.</p>';
        return;
    }

    if (!filteredData || filteredData.length === 0) {
        chartElement.innerHTML =
            '<p class="chart-placeholder">No valid observations available.</p>';
        return;
    }

    const monthNames = [
        "Jan", "Feb", "Mar", "Apr",
        "May", "Jun", "Jul", "Aug",
        "Sep", "Oct", "Nov", "Dec"
    ];

    const seasons = [
        "Winter",
        "Pre-monsoon",
        "Monsoon",
        "Post-monsoon"
    ];

    // Consistent four-colour mapping
    const colorMap = {
        "Mumbai - PM10": "#1D4ED8",
        "Pune - PM10": "#0D9488",
        "Mumbai - PM2.5": "#EA580C",
        "Pune - PM2.5": "#9333EA"
    };

    // Stable trace order and dot positions
    const traceOrder = [
        { city: "Mumbai", pollutant: "PM2.5", offset: -0.24 },
        { city: "Pune", pollutant: "PM2.5", offset: -0.08 },
        { city: "Mumbai", pollutant: "PM10", offset: 0.08 },
        { city: "Pune", pollutant: "PM10", offset: 0.24 }
    ];

    const getSeason = date => {

        const month = new Date(
            date + "T00:00:00"
        ).getMonth() + 1;

        if (month <= 2) return "Winter";
        if (month <= 5) return "Pre-monsoon";
        if (month <= 9) return "Monsoon";

        return "Post-monsoon";
    };

    // Group data by city and pollutant
    const combinations = new Map();

    filteredData.forEach(row => {

        const city = row.city_name || "Unknown";
        const pollutant = row.pollutant;

        const key = `${city}_${pollutant}`;

        if (!combinations.has(key)) {
            combinations.set(key, {
                city,
                pollutant,
                records: []
            });
        }

        combinations.get(key).records.push(row);

    });

    // Create traces in a consistent order
    const traces = traceOrder
        .filter(combination =>
            combinations.has(
                `${combination.city}_${combination.pollutant}`
            )
        )
        .map(combination => {

            const group = combinations.get(
                `${combination.city}_${combination.pollutant}`
            );

            const groups = new Map();
            const stationCounts = new Map();
            group.records.forEach(row => {

                const value = Number(row.mean);

                if (!row.date || !Number.isFinite(value)) return;

                let key;

                if (chartType === "monthly") {

                    const date = new Date(row.date + "T00:00:00");

                    const year = date.getFullYear();
                    const month = String(date.getMonth() + 1).padStart(2, "0");

                    key = `${year}-${month}`;

                }   

                else if (chartType === "daily") {
                    key = row.date;
                }

                else if (chartType === "seasonal") {
                    key = getSeason(row.date);
                }

                else {
                    return;
                }

                if (!groups.has(key)) {
                    groups.set(key, []);
                    stationCounts.set(key, new Set());
                }

                groups.get(key).push(value);

                // Track unique stations contributing to this group
                const stationId = String(row.station_id || "").trim();

                if (stationId) {
                    stationCounts.get(key).add(stationId);
                }
            });

            let labels = [...groups.keys()];

            if (chartType === "monthly") {
                    labels.sort();
                }

            else if (chartType === "daily") {
                labels.sort();
            }

            else {
                labels.sort(
                    (a, b) =>
                        seasons.indexOf(a) -
                        seasons.indexOf(b)
                );
            }

            const averages = labels.map(label => {

                const values = groups.get(label);

                return values.reduce(
                    (sum, value) => sum + value, 0
                ) / values.length;

            });

            const traceName =
                `${combination.city} - ${combination.pollutant}`;

            // Seasonal grouped dot plot
            if (chartType === "seasonal") {

                const seasonPositions = labels.map(label =>
                    seasons.indexOf(label) + combination.offset
                );

                return {

                    x: seasonPositions,
                    y: averages,

                    type: "scatter",
                    mode: "markers",

                    name: traceName,

                    marker: {
                        color: colorMap[traceName],
                        size: 11,
                        opacity: 0.9,
                        line: {
                            color: "#FFFFFF",
                            width: 1.2
                        }
                    },

                    customdata: labels.map(label => [
                    label,
                    stationCounts.get(label)?.size || 0
                ]),

                hovertemplate:
                    "<b>%{customdata[0]}</b><br>" +
                    traceName +
                    ": %{y:.1f} µg/m³<br>" +
                    "Combined average from %{customdata[1]} selected station(s)" +
                    "<extra></extra>"

                };

            }

            // Monthly and daily line charts
            return {
                x: chartType === "monthly"
                ? labels.map(label => {
                    const [year, month] = label.split("-").map(Number);
                    return `${monthNames[month - 1]} ${year}`;
                })
                : labels,
                y: averages,

                type: "scatter",

                mode: chartType === "monthly"
                    ? "lines+markers"
                    : "lines",

                name: traceName,

                connectgaps: false,

                line: {
                    width: 2.5,
                    color: colorMap[traceName],
                    dash: combination.city === "Mumbai"
                        ? "solid"
                        : "dot"
                },

                marker: {
                    size: 6,
                    color: colorMap[traceName]
                },

                hovertemplate: chartType === "monthly"
                    ? "<b>%{x}</b><br>" +
                    traceName + "<br>" +
                    "Monthly average concentration: %{y:.2f} µg/m³" +
                    "<extra></extra>"
                    : "<b>%{x|%d %B %Y}</b><br>" +
                    traceName + "<br>" +
                    "Average concentration: %{y:.2f} µg/m³" +
                    "<extra></extra>"

            };

        });

    if (traces.length === 0) {
        chartElement.innerHTML =
            '<p class="chart-placeholder">No matching city and pollutant data available.</p>';
        return;
    }

    chartElement.innerHTML = "";

    const isSeasonal = chartType === "seasonal";

    const layout = {

        autosize: true,
        height: 380,

        margin: {
            t: 75,
            r: 25,
            b: 70,
            l: 70
        },

        paper_bgcolor: "rgba(0,0,0,0)",
        plot_bgcolor: "rgba(0,0,0,0)",

        font: {
            family: "DM Sans, sans-serif",
            color: "#52616B"
        },

        xaxis: {

            title:
                chartType === "monthly" ? "Month" :
                chartType === "daily" ? "Date" : "Season",

            type: chartType === "daily"
                ? "date"
                : isSeasonal
                    ? "linear"
                    : "category",

            showgrid: false,

            showline: true,
            linecolor: "#B8C7CC",
            linewidth: 1,
            ticks: "outside",
            tickcolor: "#B8C7CC",

            ...(isSeasonal ? {
                tickmode: "array",
                tickvals: [0, 1, 2, 3],
                ticktext: seasons,
                range: [-0.5, 3.5],
                zeroline: false
            } : {})

        },

        yaxis: {

            title: "Average concentration (µg/m³)",

            rangemode: "tozero",

            gridcolor: "#E8EEF0",

            showline: true,
            linecolor: "#B8C7CC",
            linewidth: 1,
            ticks: "outside",
            tickcolor: "#B8C7CC"

        },

        legend: {
            orientation: "h",
            x: 0.5,
            xanchor: "center",
            y: 1.15,
            yanchor: "bottom",
            font: {
                size: 10
            }
        },

        hovermode: "closest"

    };

    Plotly.newPlot(
        chartElement,
        traces,
        layout,
        {
            responsive: true,
            displayModeBar: false
        }
    );

}

// ========================================
// DAILY POLLUTION - KEY INSIGHTS
// ========================================

function renderDailyPollutionInsights(filteredData) {

    const chartElement = document.getElementById("dailyTrendChart");

    if (!chartElement) return;

    const existing = document.getElementById("dailyPollutionInsights");

    if (existing) existing.remove();

    if (!filteredData || filteredData.length === 0) return;

    const thresholds = {
        "PM2.5": 60,
        "PM10": 100
    };

    // Aggregate station observations into daily city-pollutant averages
    const dailyGroups = new Map();

    filteredData.forEach(row => {

        const value = Number(row.mean);

        if (
            !row.date ||
            !row.city_name ||
            !thresholds[row.pollutant] ||
            !Number.isFinite(value)
        ) return;

        const key = `${row.city_name}_${row.pollutant}_${row.date}`;

        if (!dailyGroups.has(key)) {
            dailyGroups.set(key, {
                city: row.city_name,
                pollutant: row.pollutant,
                date: row.date,
                total: 0,
                count: 0
            });
        }

        const group = dailyGroups.get(key);

        group.total += value;
        group.count++;

    });

    const dailyAverages = [...dailyGroups.values()].map(group => ({
        ...group,
        average: group.total / group.count
    }));

    if (dailyAverages.length === 0) return;

    // Highest daily average
    const highest = dailyAverages.reduce(
        (max, item) => item.average > max.average ? item : max
    );

    // Greatest range of daily averages
    const variations = new Map();

    dailyAverages.forEach(item => {

        const key = `${item.city}_${item.pollutant}`;

        if (!variations.has(key)) {
            variations.set(key, {
                city: item.city,
                pollutant: item.pollutant,
                values: []
            });
        }

        variations.get(key).values.push(item.average);

    });

    const variationResults = [...variations.values()].map(group => {

        const values = group.values;

        return {
            ...group,
            range: Math.max(...values) - Math.min(...values)
        };

    });

    const highestVariation = variationResults.reduce(
        (max, item) => item.range > max.range ? item : max
    );

    // Count daily threshold exceedances by city and pollutant
    const exceedances = new Map();

    dailyAverages.forEach(item => {

        const key = `${item.city}_${item.pollutant}`;

        if (!exceedances.has(key)) {
            exceedances.set(key, {
                city: item.city,
                pollutant: item.pollutant,
                count: 0
            });
        }

        if (item.average > thresholds[item.pollutant]) {
            exceedances.get(key).count++;
        }

    });

    const exceedanceResults = [...exceedances.values()]
        .sort((a, b) => b.count - a.count);

    const highestExceedance = exceedanceResults[0];

    // Create insight section
    const section = document.createElement("div");

    section.id = "dailyPollutionInsights";
    section.className = "daily-insights";

    const formatDate = date => {
        return new Date(date + "T00:00:00").toLocaleDateString(
            "en-IN",
            {
                day: "numeric",
                month: "short",
                year: "numeric"
            }
        );
    };

    section.innerHTML = `
        <div class="daily-insights-heading">
            <div>
                <h4>Key Daily Insights</h4>
                <p>Important patterns identified from the selected observations</p>
            </div>
        </div>

        <div class="daily-insights-grid">

            <div class="daily-insight-item">
                <span class="insight-label">Highest daily average</span>
                <strong>${highest.average.toFixed(1)} µg/m³</strong>
                <p>
                    ${highest.city} · ${highest.pollutant}<br>
                    ${formatDate(highest.date)}
                </p>
            </div>

            <div class="daily-insight-item">
                <span class="insight-label">Largest daily variation</span>
                <strong>${highestVariation.range.toFixed(1)} µg/m³</strong>
                <p>
                    ${highestVariation.city} · ${highestVariation.pollutant}<br>
                    Difference between highest and lowest daily averages
                </p>
            </div>

            <div class="daily-insight-item daily-insight-wide">
                <span class="insight-label">Threshold observation</span>
                <strong>
                    ${highestExceedance.count} exceedance days
                </strong>
                <p>
                    ${highestExceedance.city} · ${highestExceedance.pollutant}
                    recorded the most daily exceedances in the selected results.
                    Threshold: ${thresholds[highestExceedance.pollutant]} µg/m³.
                </p>
            </div>

        </div>
    `;

    const chartsRow = chartElement.closest(".trends-secondary-charts");

        if (chartsRow) {
            chartsRow.insertAdjacentElement("afterend", section);
        }
        }

// =====================================
// MONTHLY THRESHOLD EXCEEDANCE CHART
// =====================================
function renderThresholdExceedanceChart(filteredData) {

    const chartElement = document.getElementById(
        "thresholdExceedanceChart"
    );

    if (!chartElement) return;

    if (typeof Plotly === "undefined") {
        chartElement.innerHTML =
            "Chart library could not be loaded.";
        return;
    }

    const months = [
        "Jan", "Feb", "Mar", "Apr",
        "May", "Jun", "Jul", "Aug",
        "Sep", "Oct", "Nov", "Dec"
    ];

    const thresholds = {
        "PM2.5": 60,
        "PM10": 100
    };

    // Consistent project colour mapping
    const colorMap = {
        "Mumbai_PM10": "#1D4ED8",
        "Pune_PM10": "#0D9488",
        "Mumbai_PM2.5": "#EA580C",
        "Pune_PM2.5": "#9333EA"
    };

    const combinations = [
        { city: "Mumbai", pollutant: "PM2.5" },
        { city: "Pune", pollutant: "PM2.5" },
        { city: "Mumbai", pollutant: "PM10" },
        { city: "Pune", pollutant: "PM10" }
    ];

    const traces = combinations.map(item => {

        const monthlyPercentages = months.map((month, index) => {

            const records = filteredData.filter(row => {

                const rawMean = row.mean;

                return (
                    row.city_name === item.city &&
                    row.pollutant === item.pollutant &&
                    Number(row.month) === index + 1 &&
                    getDatasetStatus(row) === "observed" &&
                    (
                        !row.validation_status ||
                        row.validation_status === "valid"
                    ) &&
                    rawMean !== null &&
                    rawMean !== undefined &&
                    rawMean !== "" &&
                    Number.isFinite(Number(rawMean))
                );
            });

            // Keep missing months as gaps
            if (records.length === 0) return null;

            const exceededRecords = records.filter(row =>
                Number(row.mean) > thresholds[item.pollutant]
            ).length;

            return Number(
                ((exceededRecords / records.length) * 100).toFixed(2)
            );
        });

        const key = `${item.city}_${item.pollutant}`;

        return {
            x: months,
            y: monthlyPercentages,

            type: "scatter",
            mode: "lines+markers",

            name: `${item.city} ${item.pollutant}`,

            line: {
                color: colorMap[key],
                width: 2.5
            },

            marker: {
                color: colorMap[key],
                size: 6
            },

            connectgaps: false,

            hovertemplate:
                "<b>" + item.city + " " + item.pollutant + "</b><br>" +
                "Month: %{x}<br>" +
                "Exceedance: %{y:.2f}%<br>" +
                "Threshold: " + thresholds[item.pollutant] +
                " µg/m³" +
                "<extra></extra>"
        };
    });

    chartElement.innerHTML = "";

    Plotly.newPlot(
        chartElement,
        traces,
        {
            autosize: true,
            height: 400,

            margin: {
                l: 60,
                r: 25,
                t: 45,
                b: 55
            },

            xaxis: {
                title: "Month",
                categoryorder: "array",
                categoryarray: months
            },

            yaxis: {
                title: "Exceedance (%)",
                range: [0, 100],
                ticksuffix: "%",
                gridcolor: "#E5ECEF",
                zeroline: false
            },

            legend: {
                orientation: "h",
                x: 0,
                y: 1.15
            },

            hovermode: "x unified",

            font: {
                family: "DM Sans, sans-serif"
            },

            paper_bgcolor: "rgba(0,0,0,0)",
            plot_bgcolor: "rgba(0,0,0,0)"
        },
        {
            responsive: true,
            displaylogo: false
        }
    );
}

// =====================================
// MONTHLY THRESHOLD - KEY INSIGHTS
// =====================================

function renderThresholdInsights(filteredData) {

    const chartElement = document.getElementById(
        "thresholdExceedanceChart"
    );

    if (!chartElement) return;

    // Remove previous insights when filters change
    const existing = document.getElementById(
        "thresholdMonthlyInsights"
    );

    if (existing) existing.remove();

    const months = [
        "January", "February", "March", "April",
        "May", "June", "July", "August",
        "September", "October", "November", "December"
    ];

    const thresholds = {
        "PM2.5": 60,
        "PM10": 100
    };

    const combinations = [
        { city: "Mumbai", pollutant: "PM2.5" },
        { city: "Pune", pollutant: "PM2.5" },
        { city: "Mumbai", pollutant: "PM10" },
        { city: "Pune", pollutant: "PM10" }
    ];

    const colorMap = {
        "Mumbai_PM10": "#1D4ED8",
        "Pune_PM10": "#0D9488",
        "Mumbai_PM2.5": "#EA580C",
        "Pune_PM2.5": "#9333EA"
    };

    const insights = combinations.map(item => {

        const monthlyResults = months.map((month, index) => {

            const records = (filteredData || []).filter(row => {

                const rawMean = row.mean;

                return (
                    row.city_name === item.city &&
                    row.pollutant === item.pollutant &&
                    Number(row.month) === index + 1 &&
                    getDatasetStatus(row) === "observed" &&
                    (
                        !row.validation_status ||
                        row.validation_status === "valid"
                    ) &&
                    rawMean !== null &&
                    rawMean !== undefined &&
                    rawMean !== "" &&
                    Number.isFinite(Number(rawMean))
                );
            });

            if (records.length === 0) return null;

            const exceeded = records.filter(row =>
                Number(row.mean) > thresholds[item.pollutant]
            ).length;

            return {
                month,
                percentage: (exceeded / records.length) * 100
            };
        });

        const availableMonths = monthlyResults.filter(
            result => result !== null
        );

        if (availableMonths.length === 0) {
            return {
                ...item,
                peak: null
            };
        }

        const peak = availableMonths.reduce((highest, current) =>
            current.percentage > highest.percentage
                ? current
                : highest
        );

        return {
            ...item,
            peak
        };
    });

    const section = document.createElement("div");

    section.id = "thresholdMonthlyInsights";
    section.className = "threshold-insights";

    section.innerHTML = `
        <div class="threshold-insights-heading">
            <div>
                <h4>Monthly Exceedance Highlights</h4>
                <p>
                    Highest monthly exceedance percentage
                    for each city and pollutant
                </p>
            </div>
        </div>

        <div class="threshold-insights-grid">

            ${insights.map(item => {

                const key = `${item.city}_${item.pollutant}`;

                return `
                    <div class="threshold-insight-item">

                        <span class="threshold-insight-label">
                            ${item.city} ${item.pollutant}
                        </span>

                        ${
                            item.peak
                            ? `
                                <strong style="color:${colorMap[key]}">
                                    ${item.peak.percentage.toFixed(2)}%
                                </strong>

                                <p>
                                    Peak month: ${item.peak.month}
                                </p>
                            `
                            : `
                                <strong>—</strong>
                                <p>No valid observations available</p>
                            `
                        }

                        <span class="threshold-insight-threshold">
                            Threshold: ${thresholds[item.pollutant]} µg/m³
                        </span>

                    </div>
                `;
            }).join("")}

        </div>
    `;

    // Insert below the chart, before the existing threshold explanation
    chartElement.insertAdjacentElement("afterend", section);
}

// ========================================
// STATION ANALYSIS - LOLLIPOP COMPARISON
// ========================================

function renderStationComparisonChart(filteredData) {

    const chartElement = document.getElementById(
        "stationComparisonChart"
    );

    if (!chartElement) return;

    if (typeof Plotly === "undefined") {
        chartElement.innerHTML =
            '<p class="chart-placeholder">Chart library could not be loaded.</p>';
        return;
    }

    if (!filteredData || filteredData.length === 0) {
        chartElement.innerHTML =
            '<p class="chart-placeholder">No valid station observations available for the selected filters.</p>';
        return;
    }

    // Consistent project colours
    const colorMap = {
        "Mumbai - PM10": "#1D4ED8",
        "Pune - PM10": "#0D9488",
        "Mumbai - PM2.5": "#EA580C",
        "Pune - PM2.5": "#9333EA"
    };

    const combinations = new Map();

    // Group observations by station, city and pollutant
    filteredData.forEach(row => {

        const stationId = row.station_id;
        const city = row.city_name;
        const pollutant = row.pollutant;
        const value = Number(row.mean);

        if (
            !stationId ||
            !city ||
            !["PM10", "PM2.5"].includes(pollutant) ||
            !Number.isFinite(value) ||
            getDatasetStatus(row) !== "observed" ||
            (
                row.validation_status &&
                row.validation_status !== "valid"
            )
        ) {
            return;
        }

        const key = `${stationId}_${city}_${pollutant}`;

        if (!combinations.has(key)) {
            combinations.set(key, {
                stationId,
                city,
                pollutant,
                values: [],
                stationName:
                    stationNameMap.get(stationId) || stationId
            });
        }

        combinations.get(key).values.push(value);

    });

    // Calculate average concentration per station
    const stationResults = [...combinations.values()].map(group => {

        const average =
            group.values.reduce((sum, value) => sum + value, 0) /
            group.values.length;

        return {
            ...group,
            average
        };

    });

    if (stationResults.length === 0) {
        chartElement.innerHTML =
            '<p class="chart-placeholder">No valid station data available.</p>';
        return;
    }

    // Create readable station labels
    const stationLabels = new Map();

    stationResults.forEach(item => {

        stationLabels.set(
            item.stationId,
            `${item.stationName} (${item.city})`
        );

    });

    // Sort stations by highest average concentration
    const stationMaxValues = new Map();

    stationResults.forEach(item => {

        const current =
            stationMaxValues.get(item.stationId) || 0;

        stationMaxValues.set(
            item.stationId,
            Math.max(current, item.average)
        );

    });

    const sortedStationIds = [...stationMaxValues.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(item => item[0]);

    const sortedLabels = sortedStationIds.map(
        stationId => stationLabels.get(stationId)
    );

    // Give each station a numeric Y-axis position
    const stationPositions = new Map();

    sortedStationIds.forEach((stationId, index) => {
        stationPositions.set(stationId, index);
    });

    // Small vertical offsets separate PM10 and PM2.5 dots
    const traceOrder = [
        {
            city: "Mumbai",
            pollutant: "PM10",
            offset: -0.17
        },
        {
            city: "Pune",
            pollutant: "PM10",
            offset: -0.17
        },
        {
            city: "Mumbai",
            pollutant: "PM2.5",
            offset: 0.17
        },
        {
            city: "Pune",
            pollutant: "PM2.5",
            offset: 0.17
        }
    ];

    const traces = [];

    traceOrder.forEach(combination => {

        const traceName =
            `${combination.city} - ${combination.pollutant}`;

        const matchingResults = stationResults.filter(item =>
            item.city === combination.city &&
            item.pollutant === combination.pollutant
        );

        if (matchingResults.length === 0) return;

        const color = colorMap[traceName];

        const xPositions = [];
        const yPositions = [];

        // Prepare horizontal stems
        matchingResults.forEach(item => {

            const y =
                stationPositions.get(item.stationId) +
                combination.offset;

            xPositions.push(0, item.average, null);
            yPositions.push(y, y, null);

        });

        // Lollipop stems
        traces.push({
            x: xPositions,
            y: yPositions,

            type: "scatter",
            mode: "lines",

            line: {
                color: color,
                width: 2
            },

            hoverinfo: "skip",
            showlegend: false
        });

        // Lollipop dots
        traces.push({
            x: matchingResults.map(item => item.average),

            y: matchingResults.map(item =>
                stationPositions.get(item.stationId) +
                combination.offset
            ),

            type: "scatter",
            mode: "markers",

            name: traceName,

            marker: {
                color: color,
                size: 10,
                opacity: 0.9,
                line: {
                    color: "#FFFFFF",
                    width: 1.5
                }
            },

            customdata: matchingResults.map(item => [
                item.stationName,
                item.city,
                item.pollutant,
                item.values.length
            ]),

            hovertemplate:
                "<b>%{customdata[0]}</b><br>" +
                "City: %{customdata[1]}<br>" +
                "Pollutant: %{customdata[2]}<br>" +
                "Average: %{x:.2f} µg/m³<br>" +
                "Valid daily observations: %{customdata[3]}" +
                "<extra></extra>"
        });

    });

    const layout = {
        autosize: true,
        height: 950,

        margin: {
            t: 65,
            r: 30,
            b: 65,
            l: 180
        },

        paper_bgcolor: "rgba(0,0,0,0)",
        plot_bgcolor: "rgba(0,0,0,0)",

        font: {
            family: "DM Sans, sans-serif",
            color: "#52616B"
        },

        
        xaxis: {
            title: {
                text: "Average concentration (µg/m³)",
                font: {
                    size: 12,
                    color: "#52616B"
                },
                standoff: 15
            },

            rangemode: "tozero",

            showline: true,
            linecolor: "#82969C",
            linewidth: 1.5,

            showgrid: true,
            gridcolor: "#E3EAED",
            gridwidth: 1,

            ticks: "outside",
            tickcolor: "#82969C",
            tickwidth: 1,
            ticklen: 5,

            zeroline: false
        },

        yaxis: {
            title: {
                text: "Monitoring station",
                font: {
                    size: 12,
                    color: "#52616B"
                },
                standoff: 15
            },

            tickmode: "array",

            tickvals: sortedStationIds.map(
                (_, index) => index
            ),

            ticktext: sortedLabels,

            autorange: "reversed",
            automargin: true,

            showline: true,
            linecolor: "#82969C",
            linewidth: 1.5,

            showgrid: false,

            ticks: "outside",
            tickcolor: "#82969C",
            tickwidth: 1,
            ticklen: 5,

            tickfont: {
                size: 10,
                color: "#52616B"
            }
        },


        legend: {
            title: {
                text: "City and pollutant"
            },

            orientation: "h",
            x: 0,
            y: 1.12
        },

        hovermode: "closest"
    };

    chartElement.innerHTML = "";

    Plotly.newPlot(
        chartElement,
        traces,
        layout,
        {
            responsive: true,
            displayModeBar: false
        }
    );

}

    
        // ========================================
        // STATION ANALYSIS - TOP 10 RANKING
        // ========================================

        function renderStationRankingChart(filteredData) {

            const chartElement = document.getElementById(
                "stationRankingChart"
            );

            if (!chartElement) return;

            if (typeof Plotly === "undefined") {
                chartElement.innerHTML = "Chart library could not be loaded.";
                return;
            }

            // Group observations by station, city and pollutant
            const groups = new Map();

            filteredData.forEach(row => {

                const station = row.station_id;
                const city = row.city_name;
                const pollutant = row.pollutant;
                const value = Number(row.mean);

                if (
                    !station ||
                    !["PM10", "PM2.5"].includes(pollutant) ||
                    !Number.isFinite(value) ||
                    (city !== "Mumbai" && city !== "Pune")
                ) return;

                // Exclude flagged records
                if (
                    row.validation_status &&
                    row.validation_status !== "valid"
                ) return;

                if (
                    typeof getDatasetStatus === "function" &&
                    getDatasetStatus(row) !== "observed"
                ) return;

                const key = `${station}_${city}_${pollutant}`;

                if (!groups.has(key)) {
                    groups.set(key, {
                        station,
                        city,
                        pollutant,
                        total: 0,
                        count: 0
                    });
                }

                const group = groups.get(key);

                group.total += value;
                group.count++;

            });

            // Calculate station averages
            const averages = [...groups.values()].map(group => ({
                ...group,
                average: group.total / group.count
            }));

            // Rank each pollutant separately
            const topPM10 = averages
                .filter(item => item.pollutant === "PM10")
                .sort((a, b) => b.average - a.average)
                .slice(0, 10);

            const topPM25 = averages
                .filter(item => item.pollutant === "PM2.5")
                .sort((a, b) => b.average - a.average)
                .slice(0, 10);

            if (topPM10.length === 0 && topPM25.length === 0) {
                chartElement.innerHTML =
                    '<p class="chart-placeholder">No station data available.</p>';
                return;
            }

            // Prepare readable station names
            function getStationLabel(station) {

                const officialName =
                    stationNameMap.get(station) || station;

                return officialName
                    .replace(/,\s*(Mumbai|Pune|Pimpri-Chinchwad)\s*-\s*.*$/i, "")
                    .replace(/\s*-\s*(Mumbai|Pune|Pimpri-Chinchwad)$/i, "");

            }

            // Consistent city-pollutant colours
            const colors = {
                Mumbai_PM10: "#1D4ED8",
                Pune_PM10: "#0D9488",
                Mumbai_PM2_5: "#EA580C",
                Pune_PM2_5: "#9333EA"
            };

            const traces = [];

            // Build lollipop traces
            function createLollipopTraces(records, pollutant, prefix) {

                const cityGroups = ["Mumbai", "Pune"];

                cityGroups.forEach(city => {

                    const cityRecords = records
                        .map((item, index) => ({
                            ...item,
                            rank: index + 1
                        }))
                        .filter(item => item.city === city);

                    if (cityRecords.length === 0) return;

                    const colorKey =
                        pollutant === "PM2.5" ? "PM2_5" : pollutant;

                    const color = colors[`${city}_${colorKey}`];

                    // Lollipop stems
                    const stemX = [];
                    const stemY = [];

                    cityRecords.forEach(item => {

                        const position = `${prefix}-${item.rank}`;

                        stemX.push(0, item.average, null);
                        stemY.push(position, position, null);

                    });

                    traces.push({
                        type: "scatter",
                        mode: "lines",
                        x: stemX,
                        y: stemY,
                        line: {
                            color: color,
                            width: 2
                        },
                        showlegend: false,
                        hoverinfo: "skip"
                    });

                    // Lollipop markers
                    traces.push({
                        type: "scatter",
                        mode: "markers",
                        name: `${city} - ${pollutant}`,

                        x: cityRecords.map(item => item.average),

                        y: cityRecords.map(item =>
                            `${prefix}-${item.rank}`
                        ),

                        customdata: cityRecords.map(item => [
                            item.rank,
                            getStationLabel(item.station),
                            item.station,
                            item.city,
                            item.count
                        ]),

                        marker: {
                            color: color,
                            size: 11,
                            line: {
                                color: "#FFFFFF",
                                width: 1.5
                            }
                        },

                        hovertemplate:
                            "<b>Rank: %{customdata[0]}</b><br>" +
                            "Station: %{customdata[1]}<br>" +
                            "Station ID: %{customdata[2]}<br>" +
                            "City: %{customdata[3]}<br>" +
                            "Pollutant: " + pollutant + "<br>" +
                            "Average: %{x:.2f} µg/m³<br>" +
                            "Valid daily observations: %{customdata[4]}" +
                            "<extra></extra>"
                    });

                });

            }

            createLollipopTraces(topPM10, "PM10", "pm10");
            createLollipopTraces(topPM25, "PM2.5", "pm25");

            // Ranking labels
            const yValues = [
                ...topPM10.map((item, index) => `pm10-${index + 1}`),
                ...topPM25.map((item, index) => `pm25-${index + 1}`)
            ];

            const yLabels = [
                ...topPM10.map((item, index) =>
                    `${index + 1}. ${getStationLabel(item.station)}`
                ),
                ...topPM25.map((item, index) =>
                    `${index + 1}. ${getStationLabel(item.station)}`
                )
            ];

            chartElement.innerHTML = "";

            Plotly.newPlot(
                chartElement,
                traces,
                {
                    autosize: true,
                    height: 850,

                    margin: {
                        t: 75,
                        r: 35,
                        b: 75,
                        l: 230
                    },

                    paper_bgcolor: "rgba(0,0,0,0)",
                    plot_bgcolor: "rgba(0,0,0,0)",

                    font: {
                        family: "DM Sans, sans-serif",
                        color: "#52616B",
                        size: 11
                    },

                    xaxis: {
                        title: {
                            text: "Average concentration (µg/m³)",
                            standoff: 15
                        },
                        rangemode: "tozero",
                        showline: true,
                        linecolor: "#82969C",
                        linewidth: 1.5,
                        showgrid: true,
                        gridcolor: "#E3EAED",
                        ticks: "outside",
                        zeroline: false
                    },

                    yaxis: {
                        title: {
                            text: "Monitoring station ranking",
                            standoff: 15
                        },
                        tickmode: "array",
                        tickvals: yValues,
                        ticktext: yLabels,
                        categoryorder: "array",
                        categoryarray: yValues,
                        autorange: "reversed",
                        automargin: true,
                        showline: true,
                        linecolor: "#82969C",
                        linewidth: 1.5,
                        showgrid: false,
                        ticks: "outside",
                        tickfont: {
                            size: 10,
                            color: "#52616B"
                        }
                    },

                    legend: {
                        orientation: "h",
                        y: 1.12,
                        x: 0
                    }
                },
                {
                    responsive: true,
                    displayModeBar: false
                }
            );

        }


        // ========================================
        // STATION ANALYSIS - DETAILS TABLE
        // ========================================

        let stationTableSort = {
            key: "station",
            direction: "asc"
        };

        let stationTableSearchTerm = "";
        let stationTableCurrentPage = 1;
        const stationTablePageSize = 10;
        let currentStationTableData = [];

        function renderStationDetailsTable(filteredData) {
            currentStationTableData = filteredData;

            const tableElement = document.getElementById(
                "stationDetailsTable"
            );

            const searchInput = document.getElementById(
                "stationTableSearch"
            );
            
            const countElement = document.getElementById(
                "stationTableCount"
            );

            if (!tableElement) return;

            // Escape HTML before displaying external data
            function escapeHTML(value) {
                return String(value ?? "").replace(/[&<>"']/g, char => ({
                    "&": "&amp;",
                    "<": "&lt;",
                    ">": "&gt;",
                    '"': "&quot;",
                    "'": "&#39;"
                })[char]);
            }

            // Group by station and pollutant
            const groups = new Map();

            filteredData.forEach(row => {

                const station = row.station_id;
                const pollutant = row.pollutant;
                const mean = Number(row.mean);

                if (
                    !station ||
                    !["PM10", "PM2.5"].includes(pollutant) ||
                    !Number.isFinite(mean)
                ) return;

                const key = `${station}_${pollutant}`;

                if (!groups.has(key)) {
                    groups.set(key, {
                        station,
                        pollutant,
                        city: row.city_name || "Unknown",
                        total: 0,
                        count: 0,
                        minimum: Infinity,
                        maximum: -Infinity
                    });
                }

                const group = groups.get(key);

                group.total += mean;
                group.count++;

                const minValue = Number(row.min);
                const maxValue = Number(row.max);

                if (Number.isFinite(minValue)) {
                    group.minimum = Math.min(group.minimum, minValue);
                }

                if (Number.isFinite(maxValue)) {
                    group.maximum = Math.max(group.maximum, maxValue);
                }

            });

            const records = [...groups.values()].map(group => ({
                ...group,
                average: group.total / group.count,
                minimum: group.minimum === Infinity ? null : group.minimum,
                maximum: group.maximum === -Infinity ? null : group.maximum,
                stationName:
                    stationNameMap.get(group.station) || group.station
            }));

            // Search station name or city
            const searchTerm = stationTableSearchTerm
                .trim()
                .toLowerCase();

            let displayedRecords = records.filter(record => {

                const searchableText = [
                    record.stationName,
                    record.city,
                    record.pollutant
                ].join(" ").toLowerCase();

                return searchableText.includes(searchTerm);

            });

            // Sort records
            displayedRecords.sort((a, b) => {

                let first = a[stationTableSort.key];
                let second = b[stationTableSort.key];

                if (typeof first === "string") {
                    first = first.toLowerCase();
                    second = String(second ?? "").toLowerCase();
                }

                if (first === null || first === undefined) return 1;
                if (second === null || second === undefined) return -1;

                if (first < second) {
                    return stationTableSort.direction === "asc" ? -1 : 1;
                }

                if (first > second) {
                    return stationTableSort.direction === "asc" ? 1 : -1;
                }

                return 0;

            });
            // Pagination
            const totalRecords = displayedRecords.length;

            const totalPages = Math.max(
                1,
                Math.ceil(totalRecords / stationTablePageSize)
            );

            stationTableCurrentPage = Math.min(
                stationTableCurrentPage,
                totalPages
            );

            const startIndex =
                (stationTableCurrentPage - 1) * stationTablePageSize;

            const endIndex = Math.min(
                startIndex + stationTablePageSize,
                totalRecords
            );

            const pageRecords = displayedRecords.slice(
                startIndex,
                endIndex
            );

            // Update record count
            if (countElement) {
                countElement.textContent =
                    `Showing ${totalRecords === 0 ? 0 : startIndex + 1}-${endIndex} of ${totalRecords} records`;
            }

            if (displayedRecords.length === 0) {
                tableElement.innerHTML =
                    '<div class="no-station-results">No matching station records found.</div>';
                return;
            }

            const columns = [
                { key: "stationName", label: "Station Name" },
                { key: "city", label: "City" },
                { key: "pollutant", label: "Pollutant" },
                { key: "average", label: "Average (µg/m³)" },
                { key: "minimum", label: "Minimum (µg/m³)" },
                { key: "maximum", label: "Maximum (µg/m³)" },
                { key: "count", label: "Observations" }
            ];

            const headerHTML = columns.map(column => {

                const activeSort = stationTableSort.key === column.key;

                const indicator = activeSort
                    ? (stationTableSort.direction === "asc" ? "↑" : "↓")
                    : "↕";

                return `
                    <th data-sort="${column.key}">
                        ${column.label}
                        <span class="sort-indicator">${indicator}</span>
                    </th>
                `;

            }).join("");

            const bodyHTML = pageRecords.map(record => {

                const formatValue = value =>
            value === null ? "—" : value.toFixed(2);

        return `
            <tr>
                <td>${escapeHTML(record.stationName)}</td>
                <td>${escapeHTML(record.city)}</td>
                <td>${escapeHTML(record.pollutant)}</td>
                <td>${formatValue(record.average)}</td>
                <td>${formatValue(record.minimum)}</td>
                <td>${formatValue(record.maximum)}</td>
                <td>${record.count}</td>
            </tr>
        `;

            }).join("");

           
            tableElement.innerHTML = `            
                <!-- STATION DETAILS INFORMATION -->
                <div class="station-table-summary">

                    <div class="dataset-summary-heading">
                        <i data-lucide="info"></i>
                        <h4>About Station-Level Details</h4>
                    </div>

                    <p>
                        This table provides a station-wise summary of daily air
                        quality measurements recorded during 2024. Each row
                        represents a monitoring station and a pollutant.
                    </p>

                    <div class="dataset-column-explanations">

                        <div>
                            <strong>Average Concentration</strong>
                            <span>Average of the available daily mean concentrations.</span>
                        </div>

                        <div>
                            <strong>Minimum Concentration</strong>
                            <span>Lowest recorded daily minimum concentration.</span>
                        </div>

                        <div>
                            <strong>Maximum Concentration</strong>
                            <span>Highest recorded daily maximum concentration.</span>
                        </div>

                        <div>
                            <strong>Observations</strong>
                            <span>Number of valid daily measurement records available for that station and pollutant.</span>
                        </div>

                    </div>

                    <p class="station-summary-note">
                        All concentration values are expressed in µg/m³.
                        Statistics are calculated from available valid daily records.
                    </p>

                </div>

                <!-- STATION DETAILS TABLE -->
                <div class="station-table-scroll">

                    <table class="station-details-table">

                        <thead>
                            <tr>${headerHTML}</tr>
                        </thead>

                        <tbody>
                            ${bodyHTML}
                        </tbody>

                    </table>

                </div>

                <!-- STATION TABLE PAGINATION -->
                <div class="station-pagination">

                    <button
                        class="pagination-btn"
                        data-page="prev"
                        ${stationTableCurrentPage === 1 ? "disabled" : ""}
                    >
                        Previous
                    </button>

                    <span class="pagination-info">
                        Page ${stationTableCurrentPage} of ${totalPages}
                    </span>

                    <button
                        class="pagination-btn"
                        data-page="next"
                        ${stationTableCurrentPage === totalPages ? "disabled" : ""}
                    >
                        Next
                    </button>

                </div>
            `;

            // Handle column sorting
            tableElement.onclick = function(event) {

            // Pagination buttons
            const pageButton = event.target.closest(
                "button[data-page]"
            );

            if (pageButton && !pageButton.disabled) {

                if (pageButton.dataset.page === "next") {
                    stationTableCurrentPage++;
                }

                if (pageButton.dataset.page === "prev") {
                    stationTableCurrentPage--;
                }

                renderStationDetailsTable(filteredData);
                return;
            }

            // Column sorting
            const header = event.target.closest("th[data-sort]");

            if (!header) return;

            const selectedKey = header.dataset.sort;

            if (stationTableSort.key === selectedKey) {
                stationTableSort.direction =
                    stationTableSort.direction === "asc" ? "desc" : "asc";
            } else {
                stationTableSort.key = selectedKey;
                stationTableSort.direction = "asc";
            }

            stationTableCurrentPage = 1;

            renderStationDetailsTable(filteredData);

        };

            // Bind search listener only once
            if (searchInput && !searchInput.dataset.bound) {

                searchInput.dataset.bound = "true";

                searchInput.addEventListener("input", function() {

                    stationTableSearchTerm = this.value;
                    stationTableCurrentPage = 1;
                    renderStationDetailsTable(currentStationTableData);

                });

            }

        }
    // =====================================
    // STATION SUMMARY CARDS
    // =====================================

    function updateStationSummaryCards(filteredData) {

        // Unique monitoring stations
        const uniqueStations = new Set(
            filteredData.map(row => row.station_id)
        );

        // Unique station-pollutant combinations
        const uniqueCombinations = new Set(
            filteredData.map(row =>
                `${row.station_id}_${row.pollutant}`
            )
        );

        // Unique pollutants
        const uniquePollutants = new Set(
            filteredData.map(row => row.pollutant)
        );

        // Update cards safely
        const stationCards = {
            stationSummaryCount: uniqueStations.size,
            stationCombinationCount: uniqueCombinations.size,
            stationPollutantCount: uniquePollutants.size,
            stationStudyPeriod: "2024"
        };

        Object.entries(stationCards).forEach(([id, value]) => {

            const element = document.getElementById(id);

            if (element) {
                element.textContent = value;
            }

        });
    }

let completenessDataCache = null;
let completenessChartLoading = false;

function renderQualityCompletenessChart() {

    const chartElement = document.getElementById(
        "qualityCompletenessChart"
    );

    if (!chartElement) return;

    if (
        completenessChartLoading ||
        completenessDataCache !== null
    ) return;

    completenessChartLoading = true;

    if (typeof Plotly === "undefined") {
        completenessChartLoading = false;
        chartElement.innerHTML =
            "Chart library could not be loaded.";
        return;
    }

    Papa.parse("../assets/data_completeness_summary_2024.csv", {
        download: true,
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,

        complete: function (results) {

            completenessDataCache = results.data;
            completenessChartLoading = false;

            const data = completenessDataCache;

            if (!data || data.length === 0) {
                chartElement.innerHTML =
                    '<p class="chart-placeholder">No completeness data available.</p>';
                return;
            }

            // Four city-pollutant combinations
            const configurations = [
                {
                    city: "Mumbai",
                    pollutant: "PM10",
                    label: "Mumbai - PM10",
                    color: "#1D4ED8"
                },
                {
                    city: "Pune",
                    pollutant: "PM10",
                    label: "Pune - PM10",
                    color: "#0D9488"
                },
                {
                    city: "Mumbai",
                    pollutant: "PM2.5",
                    label: "Mumbai - PM2.5",
                    color: "#EA580C"
                },
                {
                    city: "Pune",
                    pollutant: "PM2.5",
                    label: "Pune - PM2.5",
                    color: "#9333EA"
                }
            ];

            const traces = [];

            const categoryLabels = [];

            configurations.forEach(config => {

                const record = data.find(row =>
                    String(row.city_name).trim() === config.city &&
                    String(row.pollutant).trim() === config.pollutant
                );

                if (!record) {
                    console.warn(
                        "Completeness record not found:",
                        config.label
                    );
                    return;
                }

                const completeness = Number(
                    record.completeness_percentage
                );

                if (!Number.isFinite(completeness)) {
                    console.warn(
                        "Invalid completeness percentage:",
                        config.label
                    );
                    return;
                }

                categoryLabels.push(config.label);

                traces.push({

                    type: "scatter",
                    mode: "markers+text",

                    name: config.label,

                    x: [completeness],
                    y: [config.label],

                    text: [
                        completeness.toFixed(2) + "%"
                    ],

                    textposition: "middle right",

                    textfont: {
                        size: 11,
                        color: "#52616B"
                    },

                    marker: {
                        color: config.color,
                        size: 15,
                        line: {
                            color: "#FFFFFF",
                            width: 2
                        }
                    },

                    customdata: [[
                        record.expected_records,
                        record.observed_records,
                        record.missing_records,
                        record.missing_percentage
                    ]],

                    hovertemplate:
                        "<b>" + config.label + "</b><br>" +
                        "Completeness: %{x:.2f}%<br>" +
                        "Expected records: %{customdata[0]:,}<br>" +
                        "Observed records: %{customdata[1]:,}<br>" +
                        "Missing records: %{customdata[2]:,}<br>" +
                        "Missing: %{customdata[3]:.2f}%" +
                        "<extra></extra>"

                });

            });

            if (traces.length === 0) {
                chartElement.innerHTML =
                    '<p class="chart-placeholder">No valid completeness records found.</p>';
                return;
            }

            const layout = {

                autosize: true,
                height: 420,

                margin: {
                    l: 145,
                    r: 85,
                    t: 45,
                    b: 65
                },

                paper_bgcolor: "rgba(0,0,0,0)",
                plot_bgcolor: "rgba(0,0,0,0)",

                font: {
                    family: "DM Sans, sans-serif",
                    color: "#526B78",
                    size: 11
                },

                xaxis: {
                    title: {
                        text: "Data Completeness (%)",
                        standoff: 15
                    },

                    range: [0, 110],

                    showline: true,
                    linecolor: "#82969C",
                    linewidth: 1,

                    showgrid: true,
                    gridcolor: "#E3EAED",

                    ticks: "outside",
                    zeroline: false
                },

                yaxis: {
                    title: {
                        text: "City and pollutant",
                        standoff: 15
                    },

                    tickmode: "array",
                    tickvals: categoryLabels,
                    ticktext: categoryLabels,

                    categoryorder: "array",
                    categoryarray: categoryLabels,

                    autorange: "reversed",
                    automargin: true,

                    showline: true,
                    linecolor: "#82969C",
                    linewidth: 1,

                    showgrid: false,
                    ticks: "outside"
                },

                showlegend: false

            };

            chartElement.innerHTML = "";

            Plotly.newPlot(
                chartElement,
                traces,
                layout,
                {
                    responsive: true,
                    displayModeBar: false
                }
            );

        },

        error: function (error) {

            completenessChartLoading = false;

            console.error(
                "Completeness data loading failed:",
                error
            );

            chartElement.innerHTML =
                "Unable to load completeness data.";

        }
    });
}    
        // =====================================
        // MISSING DATA ANALYSIS
        // =====================================

        function renderMissingDataCharts() {

            if (!dashboardData || dashboardData.length === 0) return;

            if (typeof Plotly === "undefined") {
                console.warn("Plotly library is not available.");
                return;
            }

            const missingData = dashboardData.filter(
                row => row.record_status === "missing"
            );

            const colors = {
                Mumbai_PM10: "#1D4ED8",
                Pune_PM10: "#0D9488",
                Mumbai_PM2_5: "#EA580C",
                Pune_PM2_5: "#9333EA"
            };

            const configurations = [
                {
                    city: "Mumbai",
                    pollutant: "PM10",
                    key: "Mumbai_PM10",
                    label: "Mumbai - PM10"
                },
                {
                    city: "Pune",
                    pollutant: "PM10",
                    key: "Pune_PM10",
                    label: "Pune - PM10"
                },
                {
                    city: "Mumbai",
                    pollutant: "PM2.5",
                    key: "Mumbai_PM2_5",
                    label: "Mumbai - PM2.5"
                },
                {
                    city: "Pune",
                    pollutant: "PM2.5",
                    key: "Pune_PM2_5",
                    label: "Pune - PM2.5"
                }
            ];

            // =====================================
            // 1. MISSING RECORDS BY STATION
            // LOLLIPOP CHART
            // =====================================

            const stationGroups = new Map();

            missingData.forEach(row => {

                const city = row.city_name;
                const station = row.station_id;
                const pollutant = row.pollutant;

                if (
                    !station ||
                    !["Mumbai", "Pune"].includes(city) ||
                    !["PM10", "PM2.5"].includes(pollutant)
                ) return;

                const key = `${city}_${station}_${pollutant}`;

                if (!stationGroups.has(key)) {
                    stationGroups.set(key, {
                        city,
                        station,
                        pollutant,
                        count: 0
                    });
                }

                stationGroups.get(key).count++;

            });

            // Select top 15 station-pollutant combinations
            const topStations = [...stationGroups.values()]
                .sort((a, b) => b.count - a.count)
                .slice(0, 15);

            const stationChart = document.getElementById(
                "missingStationChart"
            );

            if (stationChart) {

                stationChart.innerHTML = "";

                if (topStations.length === 0) {

                    stationChart.innerHTML =
                        '<p class="chart-placeholder">No missing station records available.</p>';

                } else {

                    // Readable station labels
                    const stationLabels = topStations.map(row => {

                        const fullName =
                            stationNameMap.get(row.station) || row.station;

                        const shortName = fullName
                            .replace(/,\s*(Mumbai|Pune|Pimpri-Chinchwad).*$/i, "")
                            .replace(/\s*-\s*(MPCB|CPCB).*$/i, "");

                        return `${shortName} (${row.city} - ${row.pollutant})`;

                    });

                    const traces = [];

                    // Create lollipop traces by city and pollutant
                    configurations.forEach(config => {

                        const records = topStations
                            .map((row, index) => ({
                                ...row,
                                position: index
                            }))
                            .filter(row =>
                                row.city === config.city &&
                                row.pollutant === config.pollutant
                            );

                        if (records.length === 0) return;

                        // Stem lines
                        const stemX = [];
                        const stemY = [];

                        records.forEach(row => {

                            stemX.push(0, row.count, null);
                            stemY.push(row.position, row.position, null);

                        });

                        traces.push({

                            type: "scatter",
                            mode: "lines",

                            x: stemX,
                            y: stemY,

                            line: {
                                color: colors[config.key],
                                width: 2
                            },

                            showlegend: false,
                            hoverinfo: "skip"

                        });

                        // Lollipop markers
                        traces.push({

                            type: "scatter",
                            mode: "markers",

                            name: config.label,

                            x: records.map(row => row.count),
                            y: records.map(row => row.position),

                            customdata: records.map(row => [
                                row.city,
                                row.station,
                                row.pollutant,
                                row.count
                            ]),

                            marker: {
                                color: colors[config.key],
                                size: 11,
                                line: {
                                    color: "#FFFFFF",
                                    width: 1.5
                                }
                            },

                            hovertemplate:
                                "<b>%{customdata[0]}</b><br>" +
                                "Station: %{customdata[1]}<br>" +
                                "Pollutant: %{customdata[2]}<br>" +
                                "Missing records: %{customdata[3]}" +
                                "<extra></extra>"

                        });

                    });

                    Plotly.newPlot(
                        stationChart,
                        traces,
                        {

                            autosize: true,
                            height: 650,

                            margin: {
                                l: 220,
                                r: 55,
                                t: 75,
                                b: 70
                            },

                            paper_bgcolor: "rgba(0,0,0,0)",
                            plot_bgcolor: "rgba(0,0,0,0)",

                            font: {
                                family: "DM Sans, sans-serif",
                                color: "#526B78",
                                size: 11
                            },

                            xaxis: {
                                title: {
                                    text: "Number of Missing Records",
                                    standoff: 15
                                },

                                rangemode: "tozero",

                                showline: true,
                                linecolor: "#82969C",

                                showgrid: true,
                                gridcolor: "#E3EAED",

                                ticks: "outside",
                                zeroline: false
                            },

                            yaxis: {
                                title: {
                                    text: "Monitoring Station",
                                    standoff: 15
                                },

                                tickmode: "array",

                                tickvals: topStations.map((row, index) => index),
                                ticktext: stationLabels,

                                autorange: "reversed",
                                automargin: true,

                                showline: true,
                                linecolor: "#82969C",

                                showgrid: false,
                                ticks: "outside",

                                tickfont: {
                                    size: 10
                                }
                            },

                            legend: {
                                orientation: "h",
                                x: 0,
                                y: 1.12
                            }

                        },
                        {
                            responsive: true,
                            displayModeBar: false
                        }
                    );

                }

            }

            // =====================================
            // 1A. MISSING RECORDS - STATION INSIGHTS
            // =====================================

            const existingStationInsights = document.getElementById(
                "missingStationInsights"
            );

            if (existingStationInsights) {
                existingStationInsights.remove();
            }

            const allStationGroups = [...stationGroups.values()];

            const totalMissingByCity = {
                Mumbai: 0,
                Pune: 0
            };

            const totalMissingByPollutant = {
                "PM10": 0,
                "PM2.5": 0
            };

            missingData.forEach(row => {

                if (totalMissingByCity[row.city_name] !== undefined) {
                    totalMissingByCity[row.city_name]++;
                }

                if (totalMissingByPollutant[row.pollutant] !== undefined) {
                    totalMissingByPollutant[row.pollutant]++;
                }

            });

            const highestStation = allStationGroups.length > 0
                ? allStationGroups.reduce((highest, current) =>
                    current.count > highest.count ? current : highest
                )
                : null;

            const mostAffectedCity = Object.entries(totalMissingByCity)
                .sort((a, b) => b[1] - a[1])[0];

            const mostAffectedPollutant = Object.entries(
                totalMissingByPollutant
            ).sort((a, b) => b[1] - a[1])[0];

            const stationInsights = document.createElement("div");

            stationInsights.id = "missingStationInsights";
            stationInsights.className = "missing-insights";

            stationInsights.innerHTML = `
                <div class="missing-insights-heading">
                    <h4>Station-wise Missing Data Insights</h4>
                    <p>
                        Key observations about missing records across
                        monitoring stations
                    </p>
                </div>

                <div class="missing-insights-grid">

                    <div class="missing-insight-item">
                        <span>Most affected station</span>

                        <strong>
                            ${
                                highestStation
                                ? (stationNameMap.get(highestStation.station) ||
                                   highestStation.station)
                                : "—"
                            }
                        </strong>

                        <p>
                            ${
                                highestStation
                                ? `${highestStation.count.toLocaleString("en-IN")} missing records · ${highestStation.city} · ${highestStation.pollutant}`
                                : "No missing station records available"
                            }
                        </p>
                    </div>

                    <div class="missing-insight-item">
                        <span>Most affected city</span>

                        <strong>${mostAffectedCity[0]}</strong>

                        <p>
                            ${mostAffectedCity[1].toLocaleString("en-IN")}
                            missing records
                        </p>
                    </div>

                    <div class="missing-insight-item">
                        <span>Most affected pollutant</span>

                        <strong>${mostAffectedPollutant[0]}</strong>

                        <p>
                            ${mostAffectedPollutant[1].toLocaleString("en-IN")}
                            missing records
                        </p>
                    </div>

                </div>
            `;

            if (stationChart) {
                stationChart.insertAdjacentElement(
                    "afterend",
                    stationInsights
                );
            }


            // =====================================
            // 2. MONTHLY MISSING RECORDS
            // LINE CHART
            // =====================================

            const monthlyChart = document.getElementById(
                "monthlyMissingChart"
            );

            if (monthlyChart) {

                monthlyChart.innerHTML = "";

                const monthNames = [
                    "Jan", "Feb", "Mar", "Apr",
                    "May", "Jun", "Jul", "Aug",
                    "Sep", "Oct", "Nov", "Dec"
                ];

                const monthlyGroups = {};

                // Initialize all months and combinations
                configurations.forEach(config => {

                    monthlyGroups[config.key] = Array(12).fill(0);

                });

                // Count missing records month-wise
                missingData.forEach(row => {

                    const month = Number(row.month);

                    if (
                        !Number.isInteger(month) ||
                        month < 1 ||
                        month > 12
                    ) return;

                    const config = configurations.find(item =>
                        item.city === row.city_name &&
                        item.pollutant === row.pollutant
                    );

                    if (!config) return;

                    monthlyGroups[config.key][month - 1]++;

                });

                // Create four monthly line traces
                const monthlyTraces = configurations.map(config => ({

                    type: "scatter",
                    mode: "lines+markers",

                    name: config.label,

                    x: monthNames,
                    y: monthlyGroups[config.key],

                    line: {
                        color: colors[config.key],
                        width: 2.5
                    },

                    marker: {
                        color: colors[config.key],
                        size: 8
                    },

                    hovertemplate:
                        "<b>%{x}</b><br>" +
                        config.label + "<br>" +
                        "Missing records: %{y}<extra></extra>"

                }));

                Plotly.newPlot(
                    monthlyChart,
                    monthlyTraces,
                    {

                        autosize: true,
                        height: 420,

                        margin: {
                            l: 75,
                            r: 35,
                            t: 65,
                            b: 65
                        },

                        paper_bgcolor: "rgba(0,0,0,0)",
                        plot_bgcolor: "rgba(0,0,0,0)",

                        font: {
                            family: "DM Sans, sans-serif",
                            color: "#526B78",
                            size: 11
                        },

                        xaxis: {
                            title: {
                                text: "Month",
                                standoff: 15
                            },

                            showline: true,
                            linecolor: "#82969C",

                            showgrid: false,
                            ticks: "outside"
                        },

                        yaxis: {
                            title: {
                                text: "Number of Missing Records",
                                standoff: 15
                            },

                            rangemode: "tozero",

                            showline: true,
                            linecolor: "#82969C",

                            showgrid: true,
                            gridcolor: "#E3EAED",

                            ticks: "outside",
                            zeroline: false
                        },

                        legend: {
                            orientation: "h",
                            x: 0,
                            y: 1.15
                        }

                    },
                    {
                        responsive: true,
                        displayModeBar: false
                    }
                );
                
            // =====================================
            // 2A. MONTHLY MISSING DATA INSIGHTS
            // =====================================

            const existingMonthlyInsights = document.getElementById(
                "monthlyMissingInsights"
            );

            if (existingMonthlyInsights) {
                existingMonthlyInsights.remove();
            }

            const monthlyTotals = monthNames.map((month, index) => {

                const total = configurations.reduce(
                    (sum, config) =>
                        sum + monthlyGroups[config.key][index],
                    0
                );

                return {
                    month,
                    total
                };

            });

            const totalMissingRecords = monthlyTotals.reduce(
                (sum, item) => sum + item.total,
                0
            );

            const peakMonth = monthlyTotals.reduce(
                (highest, current) =>
                    current.total > highest.total ? current : highest
            );

            const lowestMonth = monthlyTotals.reduce(
                (lowest, current) =>
                    current.total < lowest.total ? current : lowest
            );

            const monthlyInsights = document.createElement("div");

            monthlyInsights.id = "monthlyMissingInsights";
            monthlyInsights.className = "missing-insights";

            monthlyInsights.innerHTML = `
                <div class="missing-insights-heading">
                    <h4>Monthly Missing Data Insights</h4>
                    <p>
                        Highlights of missing-record patterns throughout 2024
                    </p>
                </div>

                <div class="missing-insights-grid">

                    <div class="missing-insight-item">
                        <span>Peak missing month</span>

                        <strong>
                            ${totalMissingRecords > 0 ? peakMonth.month : "—"}
                        </strong>

                        <p>
                            ${
                                totalMissingRecords > 0
                                ? `${peakMonth.total.toLocaleString("en-IN")} missing records`
                                : "No missing records available"
                            }
                        </p>
                    </div>

                    <div class="missing-insight-item">
                        <span>Lowest missing month</span>

                        <strong>
                            ${totalMissingRecords > 0 ? lowestMonth.month : "—"}
                        </strong>

                        <p>
                            ${
                                totalMissingRecords > 0
                                ? `${lowestMonth.total.toLocaleString("en-IN")} missing records`
                                : "No missing records available"
                            }
                        </p>
                    </div>

                    <div class="missing-insight-item">
                        <span>Total missing records</span>

                        <strong>
                            ${totalMissingRecords.toLocaleString("en-IN")}
                        </strong>

                        <p>Across Mumbai and Pune monitoring stations</p>
                    </div>

                </div>
            `;

            if (monthlyChart) {
                monthlyChart.insertAdjacentElement(
                    "afterend",
                    monthlyInsights
                );
            }

            }
        }

    // =====================================
    // DATASET EXPLORER
    // =====================================

    let datasetCurrentPage = 1;
    let datasetPageSize = 10;
    let datasetSortKey = "date";
    let datasetSortDirection = "desc";

    function getDatasetStatus(row) {

        if (row.record_status === "missing") {
            return "missing";
        }

        if (row.validation_status !== "valid") {
            return "flagged";
        }

        return "observed";
    }


    function escapeDatasetHTML(value) {

        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }


    function renderDatasetExplorer() {

        if (!dashboardData || dashboardData.length === 0) return;

        const searchInput = document.getElementById("datasetSearch");
        const citySelect = document.getElementById("datasetCityFilter");
        const pollutantSelect = document.getElementById("datasetPollutantFilter");
        const statusSelect = document.getElementById("datasetStatusFilter");
        const fromDate = document.getElementById("datasetStartDate");
        const toDate = document.getElementById("datasetEndDate");

        const tableBody = document.getElementById("datasetTableBody");

        if (!tableBody) return;

        const searchTerm = searchInput?.value.trim().toLowerCase() || "";
        const selectedCity = citySelect?.value || "All";
        const selectedPollutant = pollutantSelect?.value || "All";
        const selectedStatus = statusSelect?.value || "All";
        
        const start = fromDate?.value || "2024-01-01";
        const end = toDate?.value || "2024-12-31";

        // Apply filters

        let filtered = dashboardData.filter(row => {

            const stationName =
                stationNameMap.get(row.station_id) || row.station_id;

            const matchesSearch =
                !searchTerm ||
                String(row.station_id).toLowerCase().includes(searchTerm) ||
                String(stationName).toLowerCase().includes(searchTerm);

            const matchesCity =
                selectedCity === "All" ||
                row.city_name === selectedCity;

            const matchesPollutant =
                selectedPollutant === "All" ||
                row.pollutant === selectedPollutant;

            const matchesStatus =
                selectedStatus === "All" ||
                getDatasetStatus(row) === selectedStatus;

            const matchesDate =
                row.date >= start && row.date <= end;

            return matchesSearch &&
                matchesCity &&
                matchesPollutant &&
                matchesStatus &&
                matchesDate;

        });


        // Sort records

        filtered.sort((a, b) => {

            let valueA = a[datasetSortKey];
            let valueB = b[datasetSortKey];

            if (datasetSortKey === "station") {
                valueA = stationNameMap.get(a.station_id) || a.station_id;
                valueB = stationNameMap.get(b.station_id) || b.station_id;
            }

            if (datasetSortKey === "status") {
                valueA = getDatasetStatus(a);
                valueB = getDatasetStatus(b);
            }

            if (valueA == null) valueA = "";
            if (valueB == null) valueB = "";

            if (!isNaN(Number(valueA)) && !isNaN(Number(valueB)) &&
                valueA !== "" && valueB !== "") {
                return datasetSortDirection === "asc"
                    ? Number(valueA) - Number(valueB)
                    : Number(valueB) - Number(valueA);
            }

            return datasetSortDirection === "asc"
                ? String(valueA).localeCompare(String(valueB))
                : String(valueB).localeCompare(String(valueA));

        });


                    // Update summary cards using filtered dataset

            const totalRecords = filtered.length;

            const observedRecords = filtered.filter(
                 row => getDatasetStatus(row) === "observed"
            ).length;

            const missingRecords = filtered.filter(
                row => row.record_status === "missing"
            ).length;

            const flaggedRecords = filtered.filter(
                row => getDatasetStatus(row) === "flagged"
            ).length;

            document.getElementById("datasetTotalRecords").textContent =
                totalRecords.toLocaleString("en-IN");

            document.getElementById("datasetObservedRecords").textContent =
                observedRecords.toLocaleString("en-IN");

            document.getElementById("datasetMissingRecords").textContent =
                missingRecords.toLocaleString("en-IN");

            document.getElementById("datasetFlaggedRecords").textContent =
                flaggedRecords.toLocaleString("en-IN");

        // Update filtered record count

        document.getElementById("datasetFilterCount").textContent =
            `Showing ${filtered.length.toLocaleString()} of ${dashboardData.length.toLocaleString()} records`;


        // Pagination

        const totalPages = Math.max(
            1,
            Math.ceil(filtered.length / datasetPageSize)
        );

        datasetCurrentPage = Math.min(datasetCurrentPage, totalPages);

        const startIndex = (datasetCurrentPage - 1) * datasetPageSize;

        const pageRecords = filtered.slice(
            startIndex,
            startIndex + datasetPageSize
        );


        // Render table

        if (pageRecords.length === 0) {

            tableBody.innerHTML = `
                <tr>
                    <td colspan="9" class="dataset-loading">
                        No matching records found.
                    </td>
                </tr>
            `;

        } else {

            tableBody.innerHTML = pageRecords.map(row => {

                const status = getDatasetStatus(row);

                const stationName =
                    stationNameMap.get(row.station_id) || row.station_id;

                const formatValue = value =>
                    value === null || value === undefined || value === ""
                        ? "—"
                        : Number.isFinite(Number(value))
                            ? Number(value).toFixed(2)
                            : "—";

                const readings =
                    row.n === null || row.n === undefined || row.n === ""
                        ? "—"
                        : row.n;

                return `
                    <tr>
                        <td>${escapeDatasetHTML(row.date)}</td>
                        <td>${escapeDatasetHTML(row.city_name)}</td>
                        <td title="${escapeDatasetHTML(row.station_id)}">
                            ${escapeDatasetHTML(stationName)}
                        </td>
                        <td>${escapeDatasetHTML(row.pollutant)}</td>
                        <td>${formatValue(row.mean)}</td>
                        <td>${formatValue(row.min)}</td>
                        <td>${formatValue(row.max)}</td>
                        <td>${escapeDatasetHTML(readings)}</td>
                        <td>
                            <span class="dataset-status ${status}">
                                ${status.charAt(0).toUpperCase() + status.slice(1)}
                            </span>
                        </td>
                    </tr>
                `;

            }).join("");

        }


        // Update pagination controls

        document.getElementById("datasetPageInfo").textContent =
            `Page ${datasetCurrentPage} of ${totalPages}`;

        document.getElementById("datasetPrevPage").disabled =
            datasetCurrentPage <= 1;

        document.getElementById("datasetNextPage").disabled =
            datasetCurrentPage >= totalPages;

    }


    // =====================================
    // DATASET FILTER EVENT LISTENERS
    // =====================================

    [
        "datasetSearch",
        "datasetCityFilter",
        "datasetPollutantFilter",
        "datasetStatusFilter",
        "datasetStartDate",
        "datasetEndDate"
    ].forEach(id => {

        const element = document.getElementById(id);

        if (element) {

            element.addEventListener("input", function () {
                datasetCurrentPage = 1;
                renderDatasetExplorer();
            });

            element.addEventListener("change", function () {
                datasetCurrentPage = 1;
                renderDatasetExplorer();
            });

        }

    });


    // Reset dataset filters

    document.getElementById("resetDatasetFilters")
        ?.addEventListener("click", function () {

            document.getElementById("datasetSearch").value = "";
            document.getElementById("datasetCityFilter").value = "All";
            document.getElementById("datasetPollutantFilter").value = "All";
            document.getElementById("datasetStatusFilter").value = "All";
            document.getElementById("datasetStartDate").value = "2024-01-01";
            document.getElementById("datasetEndDate").value = "2024-12-31";

            datasetCurrentPage = 1;
            renderDatasetExplorer();

        });


    // Page size

    document.getElementById("datasetPageSize")
        ?.addEventListener("change", function () {

            datasetPageSize = Number(this.value);
            datasetCurrentPage = 1;
            renderDatasetExplorer();

        });


    // Previous page

    document.getElementById("datasetPrevPage")
        ?.addEventListener("click", function () {

            if (datasetCurrentPage > 1) {
                datasetCurrentPage--;
                renderDatasetExplorer();
            }

        });


    // Next page

    document.getElementById("datasetNextPage")
        ?.addEventListener("click", function () {

            datasetCurrentPage++;
            renderDatasetExplorer();

        });

    // =====================================
    // DATASET TABLE COLUMN SORTING
    // =====================================

    document.querySelectorAll("#page-dataset th[data-sort]")
        .forEach(header => {

            header.style.cursor = "pointer";
            header.title = "Click to sort";

            header.addEventListener("click", function () {

                const selectedKey = this.dataset.sort;

                // Toggle direction for the same column
                if (datasetSortKey === selectedKey) {

                    datasetSortDirection =
                        datasetSortDirection === "asc" ? "desc" : "asc";

                } else {

                    datasetSortKey = selectedKey;
                    datasetSortDirection = "asc";

                }

                // Return to first page after sorting
                datasetCurrentPage = 1;

                // Refresh table
                renderDatasetExplorer();

                // Update header indicators
                document.querySelectorAll("#page-dataset th[data-sort]")
                    .forEach(th => {

                        const key = th.dataset.sort;
                        const originalText = th.textContent
                            .replace(/[↕↑↓]/g, "")
                            .trim();

                        if (key === datasetSortKey) {

                            th.textContent =
                                originalText +
                                (datasetSortDirection === "asc" ? " ↑" : " ↓");

                        } else {

                            th.textContent = originalText + " ↕";

                        }

                    });

            });

        });
    
// =====================================
// WEATHER CORRELATION HEATMAP
// INTERACTIVE PLOTLY VISUALIZATION
// =====================================

function renderWeatherCorrelationHeatmap() {

    const chart = document.getElementById(
        "weatherCorrelationHeatmap"
    );

    if (!chart) return;

    if (typeof Plotly === "undefined") {
        console.warn("Plotly library is not available.");
        return;
    }

    const weatherVariables = [
        "Temperature",
        "Precipitation",
        "Relative Humidity",
        "Wind Speed",
        "Cloud Cover"
    ];

    const correlationRows = [
        {
            city: "Mumbai",
            pollutant: "PM2.5",
            values: [-0.19, -0.47, -0.67, -0.46, -0.63]
        },
        {
            city: "Mumbai",
            pollutant: "PM10",
            values: [-0.12, -0.52, -0.73, -0.43, -0.67]
        },
        {
            city: "Pune",
            pollutant: "PM2.5",
            values: [-0.16, -0.41, -0.53, -0.65, -0.56]
        },
        {
            city: "Pune",
            pollutant: "PM10",
            values: [-0.19, -0.43, -0.56, -0.66, -0.60]
        }
    ];

    const rowLabels = correlationRows.map(row =>
        `${row.city} - ${row.pollutant}`
    );

    const zValues = correlationRows.map(row => row.values);

    const heatmapTrace = {

        type: "heatmap",

        x: weatherVariables,
        y: rowLabels,

        z: zValues,

        zmin: -1,
        zmax: 1,
        zmid: 0,

        colorscale: [
            [0, "#1D4ED8"],
            [0.25, "#93B4F5"],
            [0.5, "#F8FAFC"],
            [0.75, "#F5A18C"],
            [1, "#DC2626"]
        ],

        text: zValues.map(row =>
            row.map(value => value.toFixed(2))
        ),

        texttemplate: "%{text}",

        textfont: {
            family: "DM Sans, sans-serif",
            size: 13,
            color: "#263F4A"
        },

        xgap: 3,
        ygap: 3,

        colorbar: {
            title: {
                text: "Pearson r",
                side: "right"
            },
            tickvals: [-1, -0.5, 0, 0.5, 1],
            thickness: 15,
            len: 0.85,
            outlinewidth: 0
        },

        hovertemplate:
            "<b>%{y}</b><br>" +
            "Weather variable: %{x}<br>" +
            "Correlation: %{z:.2f}" +
            "<extra></extra>"

    };

    const layout = {

        autosize: true,
        height: 460,

        margin: {
            l: 125,
            r: 90,
            t: 35,
            b: 100
        },

        paper_bgcolor: "rgba(0,0,0,0)",
        plot_bgcolor: "#FFFFFF",

        font: {
            family: "DM Sans, sans-serif",
            color: "#526B78",
            size: 12
        },

        xaxis: {
            title: {
                text: "Weather Variables",
                standoff: 18
            },
            side: "bottom",
            tickangle: -20,
            automargin: true,
            showgrid: false,
            zeroline: false
        },

        yaxis: {
            title: {
                text: "City and Pollutant",
                standoff: 15
            },
            autorange: "reversed",
            automargin: true,
            showgrid: false,
            zeroline: false
        }

    };

    Plotly.newPlot(
        chart,
        [heatmapTrace],
        layout,
        {
            responsive: true,
            displayModeBar: false
        }
    );

    renderWeatherCorrelationInsights(correlationRows, weatherVariables);

}


// =====================================
// DYNAMIC WEATHER CORRELATION INSIGHTS
// =====================================

function renderWeatherCorrelationInsights(rows, variables) {

    const container = document.getElementById(
        "weatherCorrelationInsights"
    );

    if (!container) return;

    const allResults = [];

    rows.forEach(row => {

        row.values.forEach((value, index) => {

            allResults.push({
                city: row.city,
                pollutant: row.pollutant,
                variable: variables[index],
                correlation: value
            });

        });

    });

    // Strongest absolute correlation
    const strongest = allResults.reduce((a, b) =>
        Math.abs(b.correlation) > Math.abs(a.correlation) ? b : a
    );

    // Weakest absolute correlation
    const weakest = allResults.reduce((a, b) =>
        Math.abs(b.correlation) < Math.abs(a.correlation) ? b : a
    );

    // Find strongest weather variable for each city.
    // Average absolute correlation across its two pollutants.

    const cityInsights = ["Mumbai", "Pune"].map(city => {

        const variableScores = variables.map(variable => {

            const matching = allResults.filter(item =>
                item.city === city &&
                item.variable === variable
            );

            const average = matching.reduce(
                (sum, item) => sum + Math.abs(item.correlation),
                0
            ) / matching.length;

            return {
                variable,
                average
            };

        });

        variableScores.sort((a, b) => b.average - a.average);

        return {
            city,
            ...variableScores[0]
        };

    });

    const formatCorrelation = value =>
        value.toFixed(2);

    container.innerHTML = `

        <div class="weather-insight-item">

            <span class="weather-insight-icon">
                <i data-lucide="trending-down"></i>
            </span>

            <div>
                <span>Strongest association</span>

                <h4>${strongest.variable}</h4>

                <p>
                    ${strongest.city} · ${strongest.pollutant}
                    <br>
                    Correlation: ${formatCorrelation(strongest.correlation)}
                </p>
            </div>

        </div>

        <div class="weather-insight-item">

            <span class="weather-insight-icon">
                <i data-lucide="activity"></i>
            </span>

            <div>
                <span>Weakest association</span>

                <h4>${weakest.variable}</h4>

                <p>
                    ${weakest.city} · ${weakest.pollutant}
                    <br>
                    Correlation: ${formatCorrelation(weakest.correlation)}
                </p>
            </div>

        </div>

        ${cityInsights.map(item => `

            <div class="weather-insight-item">

                <span class="weather-insight-icon">
                    <i data-lucide="map-pin"></i>
                </span>

                <div>
                   <span>${item.city}'s strongest weather association</span> 

                    <h4>${item.variable}</h4>

                    <p>
                        Highest average absolute correlation
                        across PM2.5 and PM10:
                        ${item.average.toFixed(2)}
                    </p>
                </div>

            </div>

        `).join("")}

    `;

    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }

}
    // ========================================
    // 11. APPLY DASHBOARD FILTERS
    // ========================================

    function applyDashboardFilters() {

        const selectedCity = cityFilter?.value || "All";
        const selectedPollutant = pollutantFilter?.value || "All";
        const selectedStations = getSelectedStations();

        const fromDate = startDate?.value || "2024-01-01";
        const toDate = endDate?.value || "2024-12-31";

       // Apply selected filters to ALL records for KPI calculations
        const filteredKpiData = dashboardData.filter(row => {

            const cityMatch =
                selectedCity === "All" ||
                row.city_name === selectedCity;

            const pollutantMatch =
                selectedPollutant === "All" ||
                row.pollutant === selectedPollutant;

            const stationMatch =
                selectedStations.length === 0 ||
                selectedStations.includes(row.station_id);

            const dateMatch =
                row.date >= fromDate &&
                row.date <= toDate;

            return cityMatch &&
                pollutantMatch &&
                stationMatch &&
                dateMatch;

        });

        // Use only valid observed records for charts and analysis
        const filteredData = filteredKpiData.filter(row => {

            return row.record_status === "observed" &&
                row.validation_status === "valid";

        });
        // Data for monthly threshold analysis
        // Independent of city, pollutant and station filters
        const thresholdData = dashboardData.filter(row => {

            const validRecord =
                row.record_status === "observed" &&
                row.validation_status === "valid";

            const dateMatch =
                row.date >= fromDate &&
                row.date <= toDate;

            return validRecord && dateMatch;

        });
        console.log("Selected filters:", {
            city: selectedCity,
            pollutant: selectedPollutant,
            stations: selectedStations.length === 0
            ? "All Stations"
            : selectedStations
        });

        console.table(
            Object.entries(
                filteredData.reduce((counts, row) => {
                    const key = `${row.city_name} - ${row.pollutant}`;
                    counts[key] = (counts[key] || 0) + 1;
                    return counts;
                }, {})
            ).map(([combination, count]) => ({
                combination,
                count
            }))
        );

        console.log(
            "Filtered valid observations:",
            filteredData.length
        );
        updateFilteredOverviewCards(filteredKpiData);
        renderOverviewTrendChart(filteredData);
        document.dispatchEvent(new CustomEvent("airscope:filtered", { detail: filteredData }));
        renderOverviewStationChart(filteredData);
        // Pollution Trends page
        renderPollutionChart("monthlyTrendChart", filteredData, "monthly");
        renderPollutionChart("dailyTrendChart", filteredData, "daily");
        renderDailyPollutionInsights(filteredData);
        renderPollutionChart("seasonalTrendChart", filteredData, "seasonal");
        renderThresholdExceedanceChart(thresholdData);
        renderThresholdInsights(thresholdData);
        // Station Analysis page
        renderStationComparisonChart(filteredData);
        renderStationRankingChart(filteredData);
        renderStationDetailsTable(filteredData);
        updateStationSummaryCards(filteredData);
        return filteredData;

    }
    // ========================================
    // 12. FILTER EVENT LISTENERS
    // ========================================

    if (cityFilter) {

        cityFilter.addEventListener("change", function () {

            populateStationFilter();
            applyDashboardFilters();

        });

    }

        [pollutantFilter, startDate, endDate]
        .forEach(filter => {

            if (filter) {
                filter.addEventListener(
                    "change",
                    applyDashboardFilters
                );
            }

        });

    // Open and close station dropdown
    if (stationSelectButton) {

        stationSelectButton.addEventListener("click", function () {

            const isOpen = !stationOptions.hidden;

            stationOptions.hidden = isOpen;

            stationSelectButton.setAttribute(
                "aria-expanded",
                String(!isOpen)
            );

        });

    }

    // Select or deselect all stations
    if (selectAllStations) {

        selectAllStations.addEventListener("change", function () {

            document.querySelectorAll(
                "#stationCheckboxList .station-checkbox"
            ).forEach(checkbox => {
                checkbox.checked = false;
            });

            updateStationSelectLabel();
            applyDashboardFilters();

        });

    }

    // Individual station selection
    if (stationCheckboxList) {

        stationCheckboxList.addEventListener("change", function (event) {

            if (!event.target.classList.contains("station-checkbox")) {
                return;
            }

            const selectedCount = stationCheckboxList.querySelectorAll(
                ".station-checkbox:checked"
            ).length;

            // If every individual station is selected,
            // treat it as All Stations.
            if (selectedCount === 0) {
                selectAllStations.checked = true;
            } else {
                selectAllStations.checked = false;
            }

            updateStationSelectLabel();
            applyDashboardFilters();

        });

    }

    // Close dropdown when clicking outside
    document.addEventListener("click", function (event) {

        if (
            stationFilter &&
            !stationFilter.contains(event.target)
        ) {

            stationOptions.hidden = true;

            stationSelectButton?.setAttribute(
                "aria-expanded",
                "false"
            );

        }

    });


    // ========================================
    // 13. RESET FILTERS
    // ========================================

    if (resetFilters) {

        resetFilters.addEventListener("click", function () {

            if (cityFilter) cityFilter.value = "All";
            if (pollutantFilter) pollutantFilter.value = "All";
            if (startDate) startDate.value = "2024-01-01";
            if (endDate) endDate.value = "2024-12-31";

            populateStationFilter();

            if (selectAllStations) {
                selectAllStations.checked = true;
            }

            document.querySelectorAll(
                "#stationCheckboxList .station-checkbox"
            ).forEach(checkbox => {
                checkbox.checked = false;
            });

            updateStationSelectLabel();

            if (stationOptions) {
                stationOptions.hidden = true;
}
            applyDashboardFilters();

        });

    }


    // Start loading the dataset

    loadDashboardData();

    console.log("AirScope interface initialized successfully!");

});

// =====================================
// LANDING PAGE NAVIGATION ACTIVE STATE
// =====================================

const landingNavLinks = document.querySelectorAll(
    ".nav-links .nav-link"
);

landingNavLinks.forEach(link => {

    link.addEventListener("click", function () {

        // Remove active from all navigation links
        landingNavLinks.forEach(navLink => {
            navLink.classList.remove("active");
        });

        // Highlight the clicked navigation link
        this.classList.add("active");

    });

});
