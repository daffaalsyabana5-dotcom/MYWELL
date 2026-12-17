/* =========================================
   MYWELL — ACTIVITY TRACKER
   ========================================= */

document.addEventListener("DOMContentLoaded", () => {

    /* =====================================
       CONFIGURATION
    ===================================== */

    const STORAGE_KEY = "mywell_activity";
    const GOAL_KEY = "mywell_activity_target";

    const DEFAULT_GOAL = 30;
    const MIN_GOAL = 1;
    const MAX_GOAL = 1440;

    const ACTIVITY_TYPES = [
        "Walking",
        "Running",
        "Cycling",
        "Swimming",
        "Gym",
        "Yoga",
        "Stretching",
        "Dancing",
        "Sports",
        "Other"
    ];

    const INTENSITIES = [
        "Light",
        "Moderate",
        "Vigorous"
    ];


    /* =====================================
       DOM ELEMENTS
    ===================================== */

    const elements = {
        currentDate: document.getElementById("current-date"),
        activityDate: document.getElementById("activity-date"),

        form: document.getElementById("activity-form"),
        entryDate: document.getElementById("activity-entry-date"),
        type: document.getElementById("activity-type"),
        duration: document.getElementById("activity-duration"),
        intensity: document.getElementById("activity-intensity"),
        notes: document.getElementById("activity-notes"),

        status: document.getElementById("activity-status"),
        durationValue: document.getElementById("activity-duration-value"),
        durationMessage: document.getElementById("activity-duration-message"),
        countValue: document.getElementById("activity-count-value"),
        goalValue: document.getElementById("activity-goal-value"),

        progressBar: document.getElementById("activity-progress-bar"),
        progressTrack: document.querySelector(".activity-progress-track"),
        progressLabel: document.getElementById("activity-progress-label"),
        progressTarget: document.getElementById("activity-progress-target"),

        goalCircleValue: document.getElementById("activity-goal-circle-value"),
        goalForm: document.getElementById("activity-goal-form"),
        goalInput: document.getElementById("activity-goal-input"),

        history: document.getElementById("activity-history"),
        historyCount: document.getElementById("activity-count"),

        quickActivities: document.querySelectorAll(
            ".quick-activity-option"
        )
    };


    /* =====================================
       DATE UTILITIES
    ===================================== */

    function getLocalDate(date = new Date()) {

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }


    function formatDate(dateString, options = {}) {

        if (!dateString) return "-";

        const [year, month, day] = dateString.split("-").map(Number);

        const date = new Date(year, month - 1, day);

        return new Intl.DateTimeFormat("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
            ...options
        }).format(date);
    }


    function formatToday() {

        return new Intl.DateTimeFormat("id-ID", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        }).format(new Date());
    }


    /* =====================================
       STORAGE
    ===================================== */

    function readStorage(key, fallback) {

        try {

            const stored = localStorage.getItem(key);

            return stored ? JSON.parse(stored) : fallback;

        } catch (error) {

            console.error(`Gagal membaca ${key}:`, error);

            return fallback;
        }
    }


    function writeStorage(key, value) {

        try {

            localStorage.setItem(key, JSON.stringify(value));

            return true;

        } catch (error) {

            console.error(`Gagal menyimpan ${key}:`, error);

            alert("Data gagal disimpan. Periksa penyimpanan browser lo.");

            return false;
        }
    }


    function getActivityRecords() {

        const records = readStorage(STORAGE_KEY, []);

        return Array.isArray(records) ? records : [];
    }


    function saveActivityRecords(records) {

        return writeStorage(STORAGE_KEY, records);
    }


    function getActivityGoal() {

        const goal = Number(
            readStorage(GOAL_KEY, DEFAULT_GOAL)
        );

        if (
            !Number.isFinite(goal) ||
            goal < MIN_GOAL ||
            goal > MAX_GOAL
        ) {
            return DEFAULT_GOAL;
        }

        return goal;
    }


    /* =====================================
       FORMAT UTILITIES
    ===================================== */

    function formatMinutes(minutes) {

        const value = Number(minutes) || 0;

        const hours = Math.floor(value / 60);
        const remainingMinutes = value % 60;

        if (hours === 0) {
            return `${remainingMinutes} min`;
        }

        if (remainingMinutes === 0) {
            return `${hours}h`;
        }

        return `${hours}h ${remainingMinutes}m`;
    }


    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, char => {

            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[char];
        });
    }


    /* =====================================
       ACTIVITY ICONS
    ===================================== */

    function getActivityIcon(type) {

        const icons = {
            Walking: "footprints",
            Running: "timer",
            Cycling: "bike",
            Swimming: "waves",
            Gym: "dumbbell",
            Yoga: "flower-2",
            Stretching: "move",
            Dancing: "music",
            Sports: "trophy",
            Other: "activity"
        };

        return icons[type] || "activity";
    }


    function refreshIcons() {

        if (window.lucide) {
            lucide.createIcons();
        }
    }


    /* =====================================
       INITIALIZE PAGE
    ===================================== */

    function initializePage() {

        const today = getLocalDate();

        if (elements.currentDate) {
            elements.currentDate.textContent = formatToday();
        }

        if (elements.activityDate) {
            elements.activityDate.textContent = formatDate(today);
        }

        if (elements.entryDate) {
            elements.entryDate.value = today;
            elements.entryDate.max = today;
        }

        if (elements.goalInput) {
            elements.goalInput.value = getActivityGoal();
        }

        renderActivityGoal();
        renderTodaySummary();
        renderActivityHistory();

        refreshIcons();
    }


    /* =====================================
       TODAY SUMMARY
    ===================================== */

    function renderTodaySummary() {

        const today = getLocalDate();
        const records = getActivityRecords();

        const todayRecords = records.filter(record => {
            return record.date === today;
        });

        const totalMinutes = todayRecords.reduce((total, record) => {

            const minutes = Number(record.minutes);

            return total + (
                Number.isFinite(minutes) && minutes > 0
                    ? minutes
                    : 0
            );

        }, 0);

        const goal = getActivityGoal();

        const percentage = Math.min(
            Math.round((totalMinutes / goal) * 100),
            100
        );

        elements.durationValue.textContent =
            formatMinutes(totalMinutes);

        elements.countValue.textContent =
            todayRecords.length;

        elements.goalValue.textContent =
            `${goal} min`;

        if (totalMinutes === 0) {

            elements.status.textContent = "Ready to move";

            elements.durationMessage.textContent =
                "Catat aktivitas pertama lo hari ini.";

        } else if (totalMinutes >= goal) {

            elements.status.textContent = "Goal completed";

            elements.durationMessage.textContent =
                "Mantap! Target aktivitas harian lo sudah tercapai.";

        } else {

            elements.status.textContent = "Keep moving";

            const remaining = goal - totalMinutes;

            elements.durationMessage.textContent =
                `Tinggal ${remaining} menit lagi untuk mencapai target harian.`;
        }

        elements.progressBar.style.width =
            `${percentage}%`;

        elements.progressLabel.textContent =
            `${percentage}% completed`;

        elements.progressTarget.textContent =
            `${goal} min`;

        elements.progressTrack.setAttribute(
            "aria-valuenow",
            percentage
        );

        updateGoalCircle(totalMinutes, goal);
    }


    /* =====================================
       GOAL CIRCLE
    ===================================== */

    function updateGoalCircle(totalMinutes, goal) {

        const percentage = Math.min(
            (totalMinutes / goal) * 360,
            360
        );

        const circle = document.querySelector(
            ".activity-goal-circle"
        );

        if (circle) {

            circle.style.background = `
                conic-gradient(
                    var(--activity-accent) ${percentage}deg,
                    #e8eee6 ${percentage}deg
                )
            `;
        }

        if (elements.goalCircleValue) {
            elements.goalCircleValue.textContent = goal;
        }
    }


    /* =====================================
       UPDATE DAILY GOAL
    ===================================== */

    function renderActivityGoal() {

        const goal = getActivityGoal();

        if (elements.goalCircleValue) {
            elements.goalCircleValue.textContent = goal;
        }

        if (elements.goalInput) {
            elements.goalInput.value = goal;
        }

        renderTodaySummary();
    }


    function handleGoalSubmit(event) {

        event.preventDefault();

        const newGoal = Number(elements.goalInput.value);

        if (
            !Number.isFinite(newGoal) ||
            !Number.isInteger(newGoal) ||
            newGoal < MIN_GOAL ||
            newGoal > MAX_GOAL
        ) {

            alert("Target aktivitas harus berupa angka bulat antara 1 sampai 1440 menit.");

            return;
        }

        if (!writeStorage(GOAL_KEY, newGoal)) {
            return;
        }

        renderActivityGoal();

        alert(
            `Daily activity goal berhasil diperbarui menjadi ${newGoal} menit!`
        );
    }


    /* =====================================
       ADD ACTIVITY
    ===================================== */

    function handleActivitySubmit(event) {

        event.preventDefault();

        const date = elements.entryDate.value;
        const type = elements.type.value;
        const duration = Number(elements.duration.value);
        const intensity = elements.intensity.value;
        const notes = elements.notes.value.trim();

        if (!date || !type || !duration || !intensity) {

            alert("Lengkapi semua informasi aktivitas terlebih dahulu.");

            return;
        }

        if (date > getLocalDate()) {

            alert("Tanggal aktivitas tidak boleh berada di masa depan.");

            return;
        }

        if (!ACTIVITY_TYPES.includes(type)) {

            alert("Jenis aktivitas tidak valid.");

            return;
        }

        if (!Number.isInteger(duration) || duration < 1 || duration > 1440) {

            alert("Durasi harus berupa angka bulat antara 1 sampai 1440 menit.");

            return;
        }

        if (!INTENSITIES.includes(intensity)) {

            alert("Pilih intensitas aktivitas yang tersedia.");

            return;
        }

        const records = getActivityRecords();

        const newRecord = {

            id: crypto.randomUUID
                ? crypto.randomUUID()
                : `${Date.now()}-${Math.random()}`,

            date,
            type,
            minutes: duration,
            intensity,
            notes,
            createdAt: new Date().toISOString()
        };

        records.push(newRecord);

        if (!saveActivityRecords(records)) {
            return;
        }

        elements.form.reset();

        elements.entryDate.value = getLocalDate();

        renderTodaySummary();
        renderActivityHistory();

        alert("Activity berhasil disimpan! 💪");
    }


    /* =====================================
       QUICK ACTIVITIES
    ===================================== */

    function handleQuickActivity(event) {

        const button = event.target.closest(
            ".quick-activity-option"
        );

        if (!button) return;

        const type = button.dataset.activity;
        const duration = button.dataset.duration;
        const intensity = button.dataset.intensity;

        if (!ACTIVITY_TYPES.includes(type)) {
            return;
        }

        elements.type.value = type;
        elements.duration.value = duration;
        elements.intensity.value = intensity;

        // Scroll ke form agar pengguna bisa melengkapi catatan.
        elements.form.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

        elements.notes.focus({
            preventScroll: true
        });
    }


    /* =====================================
       ACTIVITY HISTORY
    ===================================== */

    function renderActivityHistory() {

        const records = getActivityRecords()
            .sort((a, b) => {

                const dateCompare = b.date.localeCompare(a.date);

                if (dateCompare !== 0) {
                    return dateCompare;
                }

                return new Date(b.createdAt || 0) -
                    new Date(a.createdAt || 0);
            });

        elements.historyCount.textContent =
            `${records.length} ${records.length === 1 ? "record" : "records"}`;

        if (records.length === 0) {

            elements.history.innerHTML = `
                <div class="activity-empty-state">

                    <div class="activity-empty-icon">
                        <i data-lucide="footprints"></i>
                    </div>

                    <strong>No activities yet</strong>

                    <p>Your movement journal will appear here.</p>

                </div>
            `;

            refreshIcons();

            return;
        }

        elements.history.innerHTML = records.map(record => {

            const safeType = escapeHTML(record.type);

            const safeDate = escapeHTML(
                formatDate(record.date, {
                    day: "numeric",
                    month: "short",
                    year: "numeric"
                })
            );

            const safeIntensity = escapeHTML(record.intensity);

            const safeDuration = Number(record.minutes) || 0;

            const safeNotes = escapeHTML(record.notes || "");

            const icon = getActivityIcon(record.type);

            const intensityClass = {
                Light: "",
                Moderate: "moderate",
                Vigorous: "vigorous"
            }[record.intensity] || "";

            return `
                <article class="activity-history-entry">

                    <div class="activity-history-entry-icon">
                        <i data-lucide="${icon}"></i>
                    </div>

                    <div class="activity-history-entry-info">

                        <strong>${safeType}</strong>

                        <span>
                            ${safeDate}
                            ${safeNotes ? ` · ${safeNotes}` : ""}
                        </span>

                    </div>

                    <strong class="activity-history-duration">
                        ${formatMinutes(safeDuration)}
                    </strong>

                    <span class="activity-intensity-badge ${intensityClass}">
                        ${safeIntensity}
                    </span>

                    <button
                        type="button"
                        class="delete-activity"
                        data-delete-activity="${escapeHTML(record.id)}"
                        aria-label="Delete activity record"
                        title="Delete activity"
                    >
                        <i data-lucide="trash-2"></i>
                    </button>

                </article>
            `;

        }).join("");

        refreshIcons();
    }


    /* =====================================
       DELETE ACTIVITY
    ===================================== */

    function handleDeleteActivity(event) {

        const button = event.target.closest(
            "[data-delete-activity]"
        );

        if (!button) return;

        const id = button.dataset.deleteActivity;

        const confirmed = confirm(
            "Yakin ingin menghapus catatan aktivitas ini?"
        );

        if (!confirmed) return;

        const records = getActivityRecords();

        const updatedRecords = records.filter(record => {
            return String(record.id) !== String(id);
        });

        if (!saveActivityRecords(updatedRecords)) {
            return;
        }

        renderTodaySummary();
        renderActivityHistory();
    }


    /* =====================================
       EVENT LISTENERS
    ===================================== */

    if (elements.form) {

        elements.form.addEventListener(
            "submit",
            handleActivitySubmit
        );
    }

    if (elements.goalForm) {

        elements.goalForm.addEventListener(
            "submit",
            handleGoalSubmit
        );
    }

    if (elements.history) {

        elements.history.addEventListener(
            "click",
            handleDeleteActivity
        );
    }

    elements.quickActivities.forEach(button => {

        button.addEventListener(
            "click",
            handleQuickActivity
        );

    });


    /* =====================================
       START APPLICATION
    ===================================== */

    initializePage();

});
