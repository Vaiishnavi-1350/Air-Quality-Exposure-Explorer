// CSV download and plain-language insights for the current filters
(() => {
    let rows = [];
    const card = document.querySelector(".dashboard-filter-card");
    if (!card) return;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "filter-reset";
    button.textContent = "Download CSV";
    button.disabled = true;
    document.getElementById("resetFilters").after(button);

    const note = document.createElement("p");
    note.className = "findings";
    note.setAttribute("aria-live", "polite");
    note.hidden = true;
    card.after(note);

    const highest = (key) => {
        const groups = {};
        rows.forEach((r) => {
            if (typeof r.mean !== "number") return;
            const g = (groups[r.pollutant + "|" + key(r)] ||= { sum: 0, n: 0, pollutant: r.pollutant, name: key(r) });
            g.sum += r.mean;
            g.n += 1;
        });
        return ["PM2.5", "PM10"].map((p) => Object.values(groups)
            .filter((g) => g.pollutant === p)
            .sort((a, b) => b.sum / b.n - a.sum / a.n)[0]).filter(Boolean);
    };

    document.addEventListener("airscope:filtered", (event) => {
        rows = event.detail || [];
        button.disabled = !rows.length;
        const lines = highest((r) => r.month_name).map((g) =>
            `${g.pollutant} was highest in ${g.name} (mean ${(g.sum / g.n).toFixed(1)} µg/m³).`);
        note.hidden = !lines.length;
        note.textContent = "For the current selection: " + lines.join(" ");
    });

    button.addEventListener("click", () => {
        const url = URL.createObjectURL(new Blob([Papa.unparse(rows)], { type: "text/csv" }));
        const link = Object.assign(document.createElement("a"), { href: url, download: "airscope_filtered.csv" });
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
})();
