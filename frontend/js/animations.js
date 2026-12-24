(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const onView = (callback) => {
        const observer = new IntersectionObserver((entries) => {
            entries.filter((e) => e.isIntersecting).forEach((e) => {
                observer.unobserve(e.target);
                callback(e.target);
            });
        }, { threshold: 0.1 });
        return observer;
    };

    // Cards in every section rise in as they appear
    const reveal = onView((el) => el.classList.replace("pro-hide", "pro-in"));
    document.querySelectorAll(
        ".feature-card, .dashboard-stat-card, .dashboard-chart-card, .dataset-stat-card, " +
        ".dataset-summary-card, .station-summary-card, .quality-summary-card, .source-card, .air-card, .findings"
    ).forEach((el) => {
        el.style.setProperty("--d", ([...el.parentElement.children].indexOf(el) % 4) * 0.1 + "s");
        el.addEventListener("animationend", (e) => {
            if (e.target === el) el.classList.remove("pro-in");
        });
        el.classList.add("pro-hide");
        reveal.observe(el);
    });

    // Charts start drawing only once visible (also after a tab switch)
    const draw = onView((el) => el.classList.replace("pro-wait", "pro-draw"));
    document.querySelectorAll(".chart-container").forEach((el) => {
        el.classList.add("pro-wait");
        draw.observe(el);
    });

    // Numbers count up, including values filled in later from the CSV files
    const written = new WeakMap();
    const count = (el) => {
        const text = el.textContent.trim();
        if (el.children.length || written.get(el) === text) return;
        const match = text.match(/^(\d[\d,]*(?:\.(\d+))?)(\D*)$/);
        if (!match || /^(19|20)\d\d$/.test(text)) return;
        const end = Number(match[1].replace(/,/g, ""));
        const decimals = (match[2] || "").length;
        const start = performance.now();
        const token = {};
        el.proToken = token;
        const step = (now) => {
            if (el.proToken !== token) return;
            const p = Math.min(Math.max((now - start) / 1000, 0), 1);
            const value = p === 1 ? text : (end * (1 - (1 - p) ** 3)).toLocaleString("en-US", {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals,
                useGrouping: match[1].includes(",")
            }) + match[3];
            written.set(el, value);
            el.textContent = value;
            if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    };
    const numbers = onView((el) => {
        count(el);
        new MutationObserver(() => count(el))
            .observe(el, { childList: true, characterData: true, subtree: true });
    });
    document.querySelectorAll(
        ".dashboard-stat-card :is(h2, h3), .dataset-stat-card :is(h2, h3, strong), " +
        ".station-summary-card h3, .quality-summary-card :is(h2, h3)"
    ).forEach((el) => numbers.observe(el));
})();
