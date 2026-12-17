document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // ELEMENTS
    // ==========================================

    const waterForm = document.getElementById("water-form");
    const goalForm = document.getElementById("goal-form");

    const customAmountInput = document.getElementById("custom-water-amount");
    const goalInput = document.getElementById("water-goal-input");

    const waterHistory = document.getElementById("water-history");

    const waterFill = document.getElementById("water-fill");
    const waterPercentage = document.getElementById("water-percentage");

    const waterConsumed = document.getElementById("water-consumed");
    const waterGoalDisplay = document.getElementById("water-goal-display");
    const waterRemaining = document.getElementById("water-remaining");

    const waterProgressTrack = document.querySelector(".water-progress-track");
    const waterProgressBar = document.getElementById("water-progress-bar");
    const waterProgressLabel = document.getElementById("water-progress-label");
    const waterProgressGoal = document.getElementById("water-progress-goal");

    const waterStatus = document.getElementById("water-status");
    const waterCount = document.getElementById("water-count");

    const goalValue = document.getElementById("goal-value");
    const goalCircle = document.querySelector(".goal-circle");

    const hydrationDate = document.getElementById("hydration-date");

    const quickAddButtons = document.querySelectorAll("[data-amount]");

    if (!waterForm || !goalForm || !waterHistory) {
        console.warn("MYWELL Hydration: Required elements not found.");
        return;
    }


    // ==========================================
    // CONFIGURATION
    // ==========================================

    const STORAGE_KEYS = {
        water: "mywell_water",
        goal: "mywell_water_target"
    };

    const DEFAULT_GOAL = 2000;


    // ==========================================
    // DATE UTILITIES
    // ==========================================

    function getLocalDate() {
        const date = new Date();

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function formatDate(dateString) {
        return new Intl.DateTimeFormat("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric"
        }).format(new Date(dateString + "T12:00:00"));
    }

    function formatTime(timestamp) {
        return new Intl.DateTimeFormat("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false
        }).format(new Date(timestamp));
    }


    // ==========================================
    // NUMBER UTILITIES
    // ==========================================

    function formatNumber(value) {
        return Number(value || 0).toLocaleString("id-ID");
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    function createId() {
        if (window.crypto?.randomUUID) {
            return window.crypto.randomUUID();
        }

        return `water-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }

    function refreshIcons() {
        if (window.lucide) {
            lucide.createIcons();
        }
    }


    // ==========================================
    // LOCAL STORAGE
    // ==========================================

    function getWaterRecords() {
        try {
            const data = JSON.parse(
                localStorage.getItem(STORAGE_KEYS.water) || "[]"
            );

            if (!Array.isArray(data)) return [];

            return data.filter(record => {
                return (
                    record &&
                    typeof record.date === "string" &&
                    Number.isFinite(Number(record.amount)) &&
                    Number(record.amount) > 0
                );
            });

        } catch (error) {
            console.error("Failed to read hydration records:", error);
            return [];
        }
    }

    function saveWaterRecords(records) {
        try {
            localStorage.setItem(
                STORAGE_KEYS.water,
                JSON.stringify(records)
            );

            return true;

        } catch (error) {
            console.error("Failed to save hydration records:", error);

            alert("Data gagal disimpan. Periksa kapasitas penyimpanan browser.");

            return false;
        }
    }

    function getWaterGoal() {
        try {
            const savedGoal = Number(
                localStorage.getItem(STORAGE_KEYS.goal)
            );

            if (
                Number.isFinite(savedGoal) &&
                savedGoal >= 250 &&
                savedGoal <= 10000
            ) {
                return savedGoal;
            }

            return DEFAULT_GOAL;

        } catch (error) {
            console.error("Failed to read water goal:", error);
            return DEFAULT_GOAL;
        }
    }

    function saveWaterGoal(goal) {
        try {
            localStorage.setItem(STORAGE_KEYS.goal, String(goal));
            return true;

        } catch (error) {
            console.error("Failed to save water goal:", error);

            alert("Daily goal gagal disimpan.");

            return false;
        }
    }


    // ==========================================
    // TODAY'S RECORDS
    // ==========================================

    function getTodayRecords() {
        const today = getLocalDate();

        return getWaterRecords().filter(
            record => record.date === today
        );
    }

    function getTodayTotal() {
        return getTodayRecords().reduce((total, record) => {
            return total + Number(record.amount || 0);
        }, 0);
    }


    // ==========================================
    // ADD WATER
    // ==========================================

    function addWater(amount) {
        const waterAmount = Number(amount);

        if (
            !Number.isFinite(waterAmount) ||
            waterAmount <= 0 ||
            waterAmount > 10000
        ) {
            alert("Please enter a valid amount between 1 and 10,000 ml.");
            return;
        }

        const records = getWaterRecords();

        const newRecord = {
            id: createId(),
            amount: waterAmount,
            date: getLocalDate(),
            createdAt: Date.now()
        };

        records.push(newRecord);

        if (!saveWaterRecords(records)) return;

        render();

        if (customAmountInput) {
            customAmountInput.value = "";
        }
    }


    // ==========================================
    // DELETE WATER
    // ==========================================

    function deleteWater(id) {
        const updatedRecords = getWaterRecords().filter(
            record => String(record.id) !== String(id)
        );

        if (!saveWaterRecords(updatedRecords)) return;

        render();
    }


    // ==========================================
    // UPDATE PROGRESS
    // ==========================================

    function updateProgress() {
        const consumed = getTodayTotal();
        const goal = getWaterGoal();

        const percentage = goal > 0
            ? Math.round((consumed / goal) * 100)
            : 0;

        const visualPercentage = Math.min(percentage, 100);
        const remaining = Math.max(goal - consumed, 0);

        // Water consumed
        if (waterConsumed) {
            waterConsumed.textContent = formatNumber(consumed);
        }

        // Daily goal
        if (waterGoalDisplay) {
            waterGoalDisplay.textContent = formatNumber(goal) + " ml";
        }

        if (goalValue) {
            goalValue.textContent = formatNumber(goal);
        }

        // Remaining water
        if (waterRemaining) {
            waterRemaining.textContent = formatNumber(remaining) + " ml";
        }

        // Percentage
        if (waterPercentage) {
            waterPercentage.textContent = percentage + "%";
        }

        // Water progress bar
        if (waterProgressBar) {
            waterProgressBar.style.width = visualPercentage + "%";
        }

        // Accessibility progress information
        if (waterProgressTrack) {
            waterProgressTrack.setAttribute("aria-valuenow", String(visualPercentage));
        }

        // Glass water level
        if (waterFill) {
            waterFill.style.height = visualPercentage + "%";
        }

        // Progress caption
        if (waterProgressLabel) {
            waterProgressLabel.textContent = percentage + "% completed";
        }

        if (waterProgressGoal) {
            waterProgressGoal.textContent = formatNumber(goal) + " ml";
        }

        // Hydration status
        if (waterStatus) {
            if (percentage >= 100) {
                waterStatus.textContent = "Daily goal reached";
            } else if (percentage >= 50) {
                waterStatus.textContent = "Almost there";
            } else {
                waterStatus.textContent = "In progress";
            }
        }

        // Goal circle
        if (goalCircle) {
            const circleProgress = visualPercentage * 3.6;

            goalCircle.style.background = `
                conic-gradient(
                    #8cac8a 0deg,
                    #8cac8a ${circleProgress}deg,
                    #edf2e9 ${circleProgress}deg,
                    #edf2e9 360deg
                )
            `;
        }
    }


    // ==========================================
    // RENDER HISTORY
    // ==========================================

    function renderHistory() {
        const records = getTodayRecords();

        const sortedRecords = records
            .slice()
            .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));

        if (waterCount) {
            waterCount.textContent = `${records.length} entries`;
        }

        if (!records.length) {
            waterHistory.innerHTML = `
                <div class="water-empty-state">

                    <div class="water-empty-icon">
                        <i data-lucide="droplet"></i>
                    </div>

                    <strong>No water intake recorded</strong>

                    <p>
                        Your hydration history will appear here.
                    </p>

                </div>
            `;

            refreshIcons();
            return;
        }

        waterHistory.innerHTML = sortedRecords.map(record => `
            <article class="water-history-entry">

                <div class="water-history-entry-icon">
                    <i data-lucide="glass-water"></i>
                </div>

                <div class="water-history-entry-info">
                    <strong>Water intake</strong>

                    <span>
                        ${formatTime(record.createdAt || Date.now())}
                    </span>
                </div>

                <div class="water-history-amount">
                    +${formatNumber(record.amount)} ml
                </div>

                <button
                    type="button"
                    class="delete-water"
                    data-delete-water="${escapeHTML(record.id)}"
                    aria-label="Delete water record"
                    title="Delete record"
                >
                    <i data-lucide="trash-2"></i>
                </button>

            </article>
        `).join("");

        refreshIcons();
    }


    // ==========================================
    // UPDATE DAILY GOAL
    // ==========================================

    function updateGoal() {
        const goal = Number(goalInput.value);

        if (
            !Number.isFinite(goal) ||
            goal < 250 ||
            goal > 10000
        ) {
            alert("Daily goal must be between 250 and 10,000 ml.");
            return;
        }

        if (!saveWaterGoal(goal)) return;

        render();

        alert("Your daily water goal has been updated!");
    }


    // ==========================================
    // QUICK ADD BUTTONS
    // ==========================================

    quickAddButtons.forEach(button => {
        button.addEventListener("click", () => {
            const amount = Number(button.dataset.amount);

            addWater(amount);
        });
    });


    // ==========================================
    // CUSTOM WATER FORM
    // ==========================================

    waterForm.addEventListener("submit", event => {
        event.preventDefault();

        const amount = Number(customAmountInput.value);

        addWater(amount);
    });


    // ==========================================
    // GOAL FORM
    // ==========================================

    goalForm.addEventListener("submit", event => {
        event.preventDefault();

        updateGoal();
    });


    // ==========================================
    // DELETE HISTORY EVENT
    // ==========================================

    waterHistory.addEventListener("click", event => {
        const button = event.target.closest("[data-delete-water]");

        if (!button) return;

        const recordId = button.dataset.deleteWater;

        deleteWater(recordId);
    });


    // ==========================================
    // MAIN RENDER
    // ==========================================

    function render() {
        updateProgress();
        renderHistory();
    }


    // ==========================================
    // INITIALIZATION
    // ==========================================

    function initialize() {
        const today = getLocalDate();
        const goal = getWaterGoal();

        if (hydrationDate) {
            hydrationDate.textContent = formatDate(today);
        }

        if (goalInput) {
            goalInput.value = goal;
        }

        render();
        refreshIcons();
    }

    initialize();

});
