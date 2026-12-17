document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("meal-form");
    const historyContainer = document.getElementById("meal-history");
    const dateInput = document.getElementById("meal-date");
    const nutritionDate = document.getElementById("nutrition-date");

    if (!form || !historyContainer || !dateInput) {
        console.warn("MYWELL Nutrition: Required elements not found.");
        return;
    }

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

    function updateDateLabel() {
        if (nutritionDate && dateInput.value) {
            nutritionDate.textContent = formatDate(dateInput.value);
        }
    }

    // ==========================================
    // LOCAL STORAGE
    // ==========================================

    function getMeals() {
        try {
            const data = JSON.parse(
                localStorage.getItem("mywell_meals") || "[]"
            );

            return Array.isArray(data) ? data : [];
        } catch (error) {
            console.error("Failed to read meal data:", error);
            return [];
        }
    }

    function saveMeals(meals) {
        try {
            localStorage.setItem(
                "mywell_meals",
                JSON.stringify(meals)
            );

            return true;
        } catch (error) {
            console.error("Failed to save meal data:", error);
            alert("Data gagal disimpan. Periksa kapasitas penyimpanan browser.");
            return false;
        }
    }

    // ==========================================
    // UTILITIES
    // ==========================================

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
        if (crypto.randomUUID) {
            return crypto.randomUUID();
        }

        return `meal-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }

    function getCategoryIcon(category) {
        const icons = {
            Breakfast: "sunrise",
            Lunch: "sun",
            Dinner: "moon",
            Snack: "cookie"
        };

        return icons[category] || "utensils";
    }

    function formatNumber(value, decimals = 0) {
        return Number(value || 0).toLocaleString("id-ID", {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals
        });
    }

    // ==========================================
    // RENDER NUTRITION SUMMARY
    // ==========================================

    function renderSummary(dailyMeals) {
        const totals = dailyMeals.reduce((result, meal) => {
            result.calories += Number(meal.calories || 0);
            result.protein += Number(meal.protein || 0);
            result.carbs += Number(meal.carbs || 0);
            result.fat += Number(meal.fat || 0);

            return result;
        }, {
            calories: 0,
            protein: 0,
            carbs: 0,
            fat: 0
        });

        document.getElementById("total-calories").textContent =
            formatNumber(totals.calories);

        document.getElementById("total-protein").textContent =
            formatNumber(totals.protein, 1) + " g";

        document.getElementById("total-carbs").textContent =
            formatNumber(totals.carbs, 1) + " g";

        document.getElementById("total-fat").textContent =
            formatNumber(totals.fat, 1) + " g";

        // Macro visualization.
        // These are display scales, not personal nutrition targets.

        document.getElementById("protein-bar").style.width =
            Math.min((totals.protein / 100) * 100, 100) + "%";

        document.getElementById("carbs-bar").style.width =
            Math.min((totals.carbs / 300) * 100, 100) + "%";

        document.getElementById("fat-bar").style.width =
            Math.min((totals.fat / 80) * 100, 100) + "%";

        document.getElementById("meal-count").textContent =
            `${dailyMeals.length} meals`;
    }

    // ==========================================
    // RENDER FOOD HISTORY
    // ==========================================

    function renderHistory(dailyMeals) {
        if (!dailyMeals.length) {
            historyContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">
                        <i data-lucide="utensils"></i>
                    </div>

                    <strong>No meals recorded yet</strong>

                    <p>
                        Your food journal will appear here.
                    </p>
                </div>
            `;

            if (window.lucide) lucide.createIcons();
            return;
        }

        const sortedMeals = dailyMeals
            .slice()
            .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));

        historyContainer.innerHTML = sortedMeals.map(meal => `
            <article class="meal-entry">

                <div class="meal-entry-icon">
                    <i data-lucide="${getCategoryIcon(meal.category)}"></i>
                </div>

                <div class="meal-entry-info">
                    <strong>${escapeHTML(meal.name)}</strong>

                    <span>
                        ${escapeHTML(meal.category)}
                        ${meal.portion ? " · " + escapeHTML(meal.portion) : ""}
                    </span>
                </div>

                <div class="meal-entry-calories">
                    <strong>${formatNumber(meal.calories)}</strong>
                    <span>kcal</span>
                </div>

                <button
                    type="button"
                    class="delete-meal"
                    data-delete="${escapeHTML(meal.id)}"
                    aria-label="Delete ${escapeHTML(meal.name)}"
                >
                    <i data-lucide="trash-2"></i>
                </button>

            </article>
        `).join("");

        if (window.lucide) lucide.createIcons();
    }

    // ==========================================
    // MAIN RENDER
    // ==========================================

    function render() {
        const selectedDate = dateInput.value;
        const meals = getMeals();

        const dailyMeals = meals.filter(
            meal => meal.date === selectedDate
        );

        updateDateLabel();
        renderSummary(dailyMeals);
        renderHistory(dailyMeals);
    }

    // ==========================================
    // ADD MEAL
    // ==========================================

    form.addEventListener("submit", event => {
        event.preventDefault();

        const meal = {
            id: createId(),

            name: document.getElementById("meal-name").value.trim(),
            category: document.getElementById("meal-category").value,
            date: dateInput.value,
            portion: document.getElementById("meal-portion").value.trim(),

            calories: Number(document.getElementById("meal-calories").value),
            protein: Number(document.getElementById("meal-protein").value),
            carbs: Number(document.getElementById("meal-carbs").value),
            fat: Number(document.getElementById("meal-fat").value),

            createdAt: Date.now()
        };

        // Validate meal information.
        if (!meal.name || !meal.date) {
            alert("Please enter the meal name and date.");
            return;
        }

        const nutritionValues = [
            meal.calories,
            meal.protein,
            meal.carbs,
            meal.fat
        ];

        if (
            nutritionValues.some(value =>
                !Number.isFinite(value) || value < 0
            )
        ) {
            alert("Nutrition values must be valid non-negative numbers.");
            return;
        }

        const meals = getMeals();
        meals.push(meal);

        if (!saveMeals(meals)) return;

        form.reset();

        // Keep the selected date after resetting the form.
        dateInput.value = meal.date;

        render();
    });

    // ==========================================
    // DELETE MEAL
    // ==========================================

    historyContainer.addEventListener("click", event => {
        const button = event.target.closest("[data-delete]");

        if (!button) return;

        const mealId = button.dataset.delete;

        const updatedMeals = getMeals().filter(
            meal => String(meal.id) !== String(mealId)
        );

        if (!saveMeals(updatedMeals)) return;

        render();
    });

    // ==========================================
    // CHANGE SELECTED DATE
    // ==========================================

    dateInput.addEventListener("change", () => {
        if (!dateInput.value) return;

        render();
    });

    // ==========================================
    // INITIALIZATION
    // ==========================================

    dateInput.value = getLocalDate();

    render();
});
