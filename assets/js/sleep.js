/* =========================================
   MYWELL — SLEEP TRACKER
   ========================================= */

document.addEventListener("DOMContentLoaded", () => {

    /* =====================================
       CONFIGURATION
    ===================================== */

    const STORAGE_KEY = "mywell_sleep";
    const GOAL_KEY = "mywell_sleep_target";

    const DEFAULT_GOAL = 8;
    const MIN_GOAL = 1;
    const MAX_GOAL = 16;

    const QUALITY_OPTIONS = [
        "Excellent",
        "Good",
        "Fair",
        "Poor"
    ];


    /* =====================================
       DOM ELEMENTS
    ===================================== */

    const elements = {
        currentDate: document.getElementById("current-date"),
        sleepDate: document.getElementById("sleep-date"),

        form: document.getElementById("sleep-form"),
        entryDate: document.getElementById("sleep-entry-date"),
        bedtime: document.getElementById("bedtime"),
        wakeUp: document.getElementById("wake-up"),
        quality: document.getElementById("sleep-quality"),
        notes: document.getElementById("sleep-notes"),

        duration: document.getElementById("sleep-duration-value"),
        durationMessage: document.getElementById("sleep-duration-message"),
        bedtimeValue: document.getElementById("sleep-bedtime-value"),
        wakeupValue: document.getElementById("sleep-wakeup-value"),
        status: document.getElementById("sleep-status"),

        progressBar: document.getElementById("sleep-progress-bar"),
        progressTrack: document.querySelector(".sleep-progress-track"),
        progressLabel: document.getElementById("sleep-progress-label"),
        progressTarget: document.getElementById("sleep-progress-target"),

        goalValue: document.getElementById("sleep-goal-value"),
        goalForm: document.getElementById("sleep-goal-form"),
        goalInput: document.getElementById("sleep-goal-input"),

        history: document.getElementById("sleep-history"),
        count: document.getElementById("sleep-count")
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
        const today = new Date();

        return new Intl.DateTimeFormat("id-ID", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        }).format(today);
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


    function getSleepRecords() {
        const records = readStorage(STORAGE_KEY, []);

        return Array.isArray(records) ? records : [];
    }


    function saveSleepRecords(records) {
        return writeStorage(STORAGE_KEY, records);
    }


    function getSleepGoal() {
        const goal = Number(readStorage(GOAL_KEY, DEFAULT_GOAL));

        if (!Number.isFinite(goal) || goal < MIN_GOAL || goal > MAX_GOAL) {
            return DEFAULT_GOAL;
        }

        return goal;
    }


    /* =====================================
       SLEEP DURATION
    ===================================== */

    function calculateDuration(bedtime, wakeUp) {

        if (!bedtime || !wakeUp) return null;

        const [bedHour, bedMinute] = bedtime.split(":").map(Number);
        const [wakeHour, wakeMinute] = wakeUp.split(":").map(Number);

        const startMinutes = bedHour * 60 + bedMinute;
        const endMinutes = wakeHour * 60 + wakeMinute;

        let durationMinutes = endMinutes - startMinutes;

        // Jika jam bangun melewati tengah malam.
        if (durationMinutes <= 0) {
            durationMinutes += 24 * 60;
        }

        // Hindari durasi yang tidak realistis untuk satu sesi.
        if (durationMinutes <= 0 || durationMinutes > 24 * 60) {
            return null;
        }

        return durationMinutes;
    }


    function formatDuration(minutes) {
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;

        return `${hours}h ${remainingMinutes}m`;
    }


    function minutesToHours(minutes) {
        return Number((minutes / 60).toFixed(2));
    }


    /* =====================================
       HTML SECURITY
    ===================================== */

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
       ICON REFRESH
    ===================================== */

    function refreshIcons() {
        if (window.lucide) {
            lucide.createIcons();
        }
    }


    /* =====================================
       INITIAL PAGE DATA
    ===================================== */

    function initializePage() {
        const today = getLocalDate();

        if (elements.currentDate) {
            elements.currentDate.textContent = formatToday();
        }

        if (elements.sleepDate) {
            elements.sleepDate.textContent = formatDate(today);
        }

        if (elements.entryDate) {
            elements.entryDate.value = today;
            elements.entryDate.max = today;
        }

        if (elements.goalInput) {
            elements.goalInput.value = getSleepGoal();
        }

        renderSleepGoal();
        renderTodaySummary();
        renderHistory();
    }


    /* =====================================
       TODAY SUMMARY
    ===================================== */

    function renderTodaySummary() {

        const today = getLocalDate();
        const records = getSleepRecords();

        const todayRecords = records
            .filter(record => record.date === today)
            .sort((a, b) => {
                return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
            });

        const latest = todayRecords[0];

        if (!latest) {

            elements.duration.textContent = "0h 0m";
            elements.bedtimeValue.textContent = "--:--";
            elements.wakeupValue.textContent = "--:--";
            elements.status.textContent = "Not recorded";

            elements.durationMessage.textContent =
                "Catat waktu tidur lo untuk melihat ringkasannya.";

            updateProgress(0);

            return;
        }

        const minutes = Number(latest.durationMinutes);

        elements.duration.textContent = formatDuration(minutes);
        elements.bedtimeValue.textContent = latest.bedtime;
        elements.wakeupValue.textContent = latest.wakeUp;

        elements.status.textContent = latest.quality;

        elements.durationMessage.textContent =
            `Kualitas tidur: ${latest.quality}. Tetap jaga rutinitas istirahat lo.`;

        updateProgress(minutesToHours(minutes));
    }


    /* =====================================
       PROGRESS
    ===================================== */

    function updateProgress(hours) {

        const goal = getSleepGoal();

        const percentage = Math.min(
            Math.round((hours / goal) * 100),
            100
        );

        const progressDegrees = Math.min(
            (hours / goal) * 360,
            360
        );

        elements.progressBar.style.width = `${percentage}%`;

        elements.progressLabel.textContent =
            `${percentage}% of daily goal`;

        elements.progressTarget.textContent = `${goal}h`;

        elements.progressTrack.setAttribute(
            "aria-valuenow",
            percentage
        );

        const circle = document.querySelector(".sleep-goal-circle");

        if (circle) {
            circle.style.background = `
                conic-gradient(
                    var(--sleep-accent) ${progressDegrees}deg,
                    #eae7f0 ${progressDegrees}deg
                )
            `;
        }
    }


    /* =====================================
       SLEEP GOAL
    ===================================== */

    function renderSleepGoal() {

        const goal = getSleepGoal();

        if (elements.goalValue) {
            elements.goalValue.textContent = goal;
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
            newGoal < MIN_GOAL ||
            newGoal > MAX_GOAL
        ) {
            alert("Target tidur harus antara 1 sampai 16 jam.");
            return;
        }

        if (!writeStorage(GOAL_KEY, newGoal)) {
            return;
        }

        renderSleepGoal();

        alert(`Sleep goal berhasil diperbarui menjadi ${newGoal} jam!`);
    }


    /* =====================================
       ADD SLEEP RECORD
    ===================================== */

    function handleSleepSubmit(event) {

        event.preventDefault();

        const date = elements.entryDate.value;
        const bedtime = elements.bedtime.value;
        const wakeUp = elements.wakeUp.value;
        const quality = elements.quality.value;
        const notes = elements.notes.value.trim();

        if (!date || !bedtime || !wakeUp || !quality) {
            alert("Lengkapi semua informasi tidur terlebih dahulu.");
            return;
        }

        // Tidak menerima catatan untuk tanggal mendatang.
        if (date > getLocalDate()) {
            alert("Tanggal tidur tidak boleh berada di masa depan.");
            return;
        }

        if (!QUALITY_OPTIONS.includes(quality)) {
            alert("Pilih kualitas tidur yang tersedia.");
            return;
        }

        const durationMinutes = calculateDuration(bedtime, wakeUp);

        if (!durationMinutes) {
            alert("Waktu tidur tidak valid.");
            return;
        }

        // Durasi di atas 20 jam perlu diperiksa ulang.
        if (durationMinutes > 20 * 60) {
            const confirmed = confirm(
                "Durasi tidur lebih dari 20 jam. Apakah waktu yang dimasukkan sudah benar?"
            );

            if (!confirmed) return;
        }

        const records = getSleepRecords();

        const newRecord = {
            id: crypto.randomUUID
                ? crypto.randomUUID()
                : `${Date.now()}-${Math.random()}`,

            date,
            bedtime,
            wakeUp,
            durationMinutes,
            hours: minutesToHours(durationMinutes),
            quality,
            notes,
            createdAt: new Date().toISOString()
        };

        records.push(newRecord);

        if (!saveSleepRecords(records)) {
            return;
        }

        elements.form.reset();

        elements.entryDate.value = getLocalDate();

        renderTodaySummary();
        renderHistory();

        alert("Sleep record berhasil disimpan! 🌙");

    }


    /* =====================================
       SLEEP HISTORY
    ===================================== */

    function renderHistory() {

        const records = getSleepRecords()
            .sort((a, b) => {
                const dateCompare = b.date.localeCompare(a.date);

                if (dateCompare !== 0) {
                    return dateCompare;
                }

                return new Date(b.createdAt || 0) -
                    new Date(a.createdAt || 0);
            });

        elements.count.textContent =
            `${records.length} ${records.length === 1 ? "record" : "records"}`;

        if (records.length === 0) {

            elements.history.innerHTML = `
                <div class="sleep-empty-state">
                    <div class="sleep-empty-icon">
                        <i data-lucide="moon-star"></i>
                    </div>

                    <strong>No sleep records yet</strong>

                    <p>Your sleep journal will appear here.</p>
                </div>
            `;

            refreshIcons();

            return;
        }

        elements.history.innerHTML = records.map(record => {

            const safeDate = escapeHTML(
                formatDate(record.date, {
                    day: "numeric",
                    month: "short",
                    year: "numeric"
                })
            );

            const safeBedtime = escapeHTML(record.bedtime);
            const safeWakeUp = escapeHTML(record.wakeUp);
            const safeQuality = escapeHTML(record.quality);
            const safeDuration = formatDuration(
                Number(record.durationMinutes)
            );

            const safeNotes = escapeHTML(record.notes || "");

            return `
                <article class="sleep-history-entry">

                    <div class="sleep-history-entry-icon">
                        <i data-lucide="moon-star"></i>
                    </div>

                    <div class="sleep-history-entry-info">

                        <strong>${safeDate}</strong>

                        <span>
                            ${safeBedtime} — ${safeWakeUp}
                            ${safeNotes ? ` · ${safeNotes}` : ""}
                        </span>

                    </div>

                    <strong class="sleep-history-duration">
                        ${safeDuration}
                    </strong>

                    <span class="sleep-quality-badge">
                        ${safeQuality}
                    </span>

                    <button
                        type="button"
                        class="delete-sleep"
                        data-delete-sleep="${escapeHTML(record.id)}"
                        aria-label="Delete sleep record"
                        title="Delete record"
                    >
                        <i data-lucide="trash-2"></i>
                    </button>

                </article>
            `;

        }).join("");

        refreshIcons();
    }


    /* =====================================
       DELETE SLEEP RECORD
    ===================================== */

    function handleDeleteRecord(event) {

        const button = event.target.closest("[data-delete-sleep]");

        if (!button) return;

        const id = button.dataset.deleteSleep;

        const confirmed = confirm(
            "Yakin ingin menghapus catatan tidur ini?"
        );

        if (!confirmed) return;

        const records = getSleepRecords();

        const updatedRecords = records.filter(record => {
            return String(record.id) !== String(id);
        });

        if (!saveSleepRecords(updatedRecords)) {
            return;
        }

        renderTodaySummary();
        renderHistory();
    }


    /* =====================================
       FORM EVENT LISTENERS
    ===================================== */

    if (elements.form) {
        elements.form.addEventListener(
            "submit",
            handleSleepSubmit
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
            handleDeleteRecord
        );
    }


    /* =====================================
       START APPLICATION
    ===================================== */

    initializePage();

    refreshIcons();

});
