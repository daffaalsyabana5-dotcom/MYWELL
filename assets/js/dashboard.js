document.addEventListener("DOMContentLoaded", () => {

    const today = new Date().toISOString().slice(0, 10);

    function getData(key) {
        try {
            return JSON.parse(localStorage.getItem(key)) || [];
        } catch {
            return [];
        }
    }

    // Nutrition
    const meals = getData("mywell_meals");
    const todayMeals = meals.filter(item => item.date === today);

    document.getElementById("nutrition-value").textContent =
        todayMeals.length;

    // Hydration
    const waterLogs = getData("mywell_water");
    const todayWater = waterLogs
        .filter(item => item.date === today)
        .reduce((total, item) => total + Number(item.amount || 0), 0);

    document.getElementById("water-value").textContent =
        todayWater.toLocaleString("id-ID");

    const waterTarget = Number(
        localStorage.getItem("mywell_water_target")
    ) || 2000;

    const waterPercent = Math.min(
        (todayWater / waterTarget) * 100,
        100
    );

    document.getElementById("water-progress").style.width =
        waterPercent + "%";

    document.getElementById("water-progress-text").textContent =
        `${Math.round(waterPercent)}% of daily target`;

    // Sleep
    const sleepLogs = getData("mywell_sleep");
    const lastSleep = sleepLogs
        .filter(item => item.date <= today)
        .sort((a, b) => b.date.localeCompare(a.date))[0];

    if (lastSleep) {
        const hours = Number(lastSleep.hours || 0);
        document.getElementById("sleep-value").textContent =
            hours.toFixed(1);

        document.getElementById("sleep-progress").style.width =
            Math.min((hours / 8) * 100, 100) + "%";
    }

    // Activity
    const activities = getData("mywell_activity");

    const todayActivity = activities.filter(
        item => item.date === today
    );

    const totalActivity = todayActivity.reduce(
        (total, item) => total + Number(item.minutes || 0),
        0
    );

    document.getElementById("activity-value").textContent =
        totalActivity;

    document.getElementById("activity-progress").style.width =
        Math.min((totalActivity / 60) * 100, 100) + "%";

    // Weekly activity chart
    const chart = document.getElementById("weekly-chart");

    if (!chart) return;

    const days = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
    const weeklyData = [];

    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);

        const dateKey = date.toISOString().slice(0, 10);

        const total = activities
            .filter(item => item.date === dateKey)
            .reduce((sum, item) => sum + Number(item.minutes || 0), 0);

        weeklyData.push({
            label: days[date.getDay()],
            value: total,
            today: i === 0
        });
    }

    const weeklyTotal = weeklyData.reduce(
        (sum, day) => sum + day.value,
        0
    );

    document.getElementById("weekly-total").textContent =
        weeklyTotal + " min";

    chart.innerHTML = weeklyData.map(day => {
        const height = Math.min((day.value / 60) * 100, 100);

        return `
            <div class="chart-column ${day.today ? "today" : ""}">
                <div class="bar-track">
                    <div
                        class="chart-bar"
                        style="height: ${height}%"
                        title="${day.value} minutes"
                    ></div>
                </div>
                <span class="chart-day">${day.label}</span>
            </div>
        `;
    }).join("");

});
