document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // CONFIGURATION & STORAGE
    // ==========================================

    const MOOD_KEY = "mywell_moods";
    const JOURNAL_KEY = "mywell_journal";

    const getStorage = (key) => {
        try {
            const data = JSON.parse(localStorage.getItem(key));
            return Array.isArray(data) ? data : [];
        } catch (error) {
            console.error(`Failed to read ${key}:`, error);
            return [];
        }
    };

    const saveStorage = (key, data) => {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error(`Failed to save ${key}:`, error);
            alert("Data gagal disimpan. Periksa ruang penyimpanan browser.");
            return false;
        }
    };

    const createId = () => {
        if (window.crypto?.randomUUID) {
            return window.crypto.randomUUID();
        }

        return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    };

    const getLocalDate = () => {
        const now = new Date();

        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    const formatDate = (dateString) => {
        if (!dateString) return "-";

        const [year, month, day] = dateString.split("-").map(Number);
        const date = new Date(year, month - 1, day);

        return date.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    };

    const escapeHTML = (value) => {
        return String(value ?? "").replace(/[&<>"']/g, (char) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    };

    const refreshIcons = () => {
        if (window.lucide) {
            window.lucide.createIcons();
        }
    };

    // ==========================================
    // PAGE DATE
    // ==========================================

    const currentDate = document.getElementById("current-date");
    const mindfulnessDate = document.getElementById("mindfulness-date");

    const today = new Date();

    const formattedToday = today.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });

    if (currentDate) {
        currentDate.textContent = formattedToday;
    }

    if (mindfulnessDate) {
        mindfulnessDate.textContent = formattedToday;
    }

    // ==========================================
    // MOOD CHECK-IN
    // ==========================================

    const moodForm = document.getElementById("mood-form");
    const moodNote = document.getElementById("mood-note");
    const moodHistory = document.getElementById("mood-history");
    const moodCount = document.getElementById("mood-count");

    const moodOptions = {
        Great: {
            label: "Great",
            emoji: "😄"
        },
        Good: {
            label: "Good",
            emoji: "🙂"
        },
        Okay: {
            label: "Okay",
            emoji: "😐"
        },
        Low: {
            label: "Low",
            emoji: "😔"
        },
        Stressed: {
            label: "Stressed",
            emoji: "😣"
        }
    };

    // Render mood history
    const renderMoodHistory = () => {
        if (!moodHistory || !moodCount) return;

        const moods = getStorage(MOOD_KEY).sort(
            (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
        );

        moodCount.textContent = moods.length;

        if (moods.length === 0) {
            moodHistory.innerHTML = `
                <div class="mindfulness-empty-state">
                    <div class="mindfulness-empty-icon">
                        <i data-lucide="heart"></i>
                    </div>

                    <strong>No mood check-ins yet</strong>

                    <p>
                        Your emotional journal will appear here.
                    </p>
                </div>
            `;

            refreshIcons();
            return;
        }

        moodHistory.innerHTML = moods.slice(0, 10).map((item) => {
            const mood = moodOptions[item.mood] || {
                label: item.mood,
                emoji: "💭"
            };

            return `
                <article class="mood-history-entry">

                    <div class="mood-history-emoji">
                        ${mood.emoji}
                    </div>

                    <div class="mood-history-info">

                        <strong>
                            ${escapeHTML(mood.label)}
                        </strong>

                        <p>
                            ${escapeHTML(item.note || "No additional note.")}
                        </p>

                        <small>
                            ${formatDate(item.date)}
                        </small>

                    </div>

                    <button
                        type="button"
                        class="mindfulness-delete"
                        data-delete-mood="${escapeHTML(item.id)}"
                        aria-label="Delete mood entry"
                        title="Delete entry"
                    >
                        <i data-lucide="trash-2"></i>
                    </button>

                </article>
            `;
        }).join("");

        refreshIcons();
    };

    // Save mood
    moodForm?.addEventListener("submit", (event) => {
        event.preventDefault();

        const selectedMood = moodForm.querySelector(
            'input[name="mood"]:checked'
        );

        if (!selectedMood) {
            alert("Pilih mood kamu terlebih dahulu.");
            return;
        }

        const moods = getStorage(MOOD_KEY);

        const newMood = {
            id: createId(),
            date: getLocalDate(),
            mood: selectedMood.value,
            note: moodNote?.value.trim() || "",
            createdAt: Date.now()
        };

        moods.unshift(newMood);

        if (!saveStorage(MOOD_KEY, moods)) return;

        moodForm.reset();
        renderMoodHistory();

        alert("Mood kamu berhasil disimpan. Take care! 💚");
    });

    // Delete mood
    moodHistory?.addEventListener("click", (event) => {
        const deleteButton = event.target.closest("[data-delete-mood]");

        if (!deleteButton) return;

        const id = deleteButton.dataset.deleteMood;

        const confirmed = confirm(
            "Yakin ingin menghapus catatan mood ini?"
        );

        if (!confirmed) return;

        const moods = getStorage(MOOD_KEY).filter(
            (item) => item.id !== id
        );

        if (!saveStorage(MOOD_KEY, moods)) return;

        renderMoodHistory();
    });

    // ==========================================
    // BOX BREATHING EXERCISE
    // ==========================================

    const breathingCircle = document.getElementById("breathing-circle");

    const breathingInstruction = document.getElementById(
        "breathing-instruction"
    );

    const breathingCountdown = document.getElementById(
        "breathing-countdown"
    );

    const breathingStart = document.getElementById("breathing-start");
    const breathingStop = document.getElementById("breathing-stop");

    const breathingStatus = document.getElementById(
        "breathing-session-status"
    );

    const breathingStages = [
        {
            name: "Inhale",
            duration: 4,
            className: "inhale"
        },
        {
            name: "Hold",
            duration: 4,
            className: "hold"
        },
        {
            name: "Exhale",
            duration: 4,
            className: "exhale"
        },
        {
            name: "Hold",
            duration: 4,
            className: "hold"
        }
    ];

    let breathingInterval = null;
    let breathingStageIndex = 0;
    let breathingRemaining = 4;
    let breathingRunning = false;

    // Update breathing visual
    const updateBreathingDisplay = () => {
        const stage = breathingStages[breathingStageIndex];

        if (breathingInstruction) {
            breathingInstruction.textContent = stage.name;
        }

        if (breathingCountdown) {
            breathingCountdown.textContent = `${breathingRemaining}s`;
        }

        if (breathingCircle) {
            breathingCircle.classList.remove(
                "inhale",
                "hold",
                "exhale"
            );

            breathingCircle.classList.add(stage.className);
        }
    };

    // Stop breathing exercise
    const stopBreathing = () => {
        clearInterval(breathingInterval);

        breathingInterval = null;
        breathingRunning = false;

        breathingStageIndex = 0;
        breathingRemaining = 4;

        if (breathingInstruction) {
            breathingInstruction.textContent = "Ready?";
        }

        if (breathingCountdown) {
            breathingCountdown.textContent = "Start when you're ready";
        }

        if (breathingCircle) {
            breathingCircle.classList.remove(
                "inhale",
                "hold",
                "exhale"
            );
        }

        if (breathingStatus) {
            breathingStatus.textContent =
                "Session stopped. Take your time.";
        }

        if (breathingStart) {
            breathingStart.disabled = false;

            breathingStart.innerHTML = `
                <i data-lucide="play"></i>
                Start Exercise
            `;
        }

        // Stop button is disabled when exercise stops
        if (breathingStop) {
            breathingStop.disabled = true;
        }

        refreshIcons();
    };

    // Start breathing exercise
    const startBreathing = () => {
        if (breathingRunning) return;

        breathingRunning = true;

        if (breathingStatus) {
            breathingStatus.textContent =
                "Follow the circle and breathe comfortably.";
        }

        if (breathingStart) {
            breathingStart.disabled = true;

            breathingStart.innerHTML = `
                <i data-lucide="activity"></i>
                Running
            `;
        }

        // Enable stop button
        if (breathingStop) {
            breathingStop.disabled = false;
        }

        updateBreathingDisplay();
        refreshIcons();

        breathingInterval = setInterval(() => {
            breathingRemaining--;

            if (breathingRemaining <= 0) {
                breathingStageIndex =
                    (breathingStageIndex + 1) % breathingStages.length;

                breathingRemaining =
                    breathingStages[breathingStageIndex].duration;
            }

            updateBreathingDisplay();

        }, 1000);
    };

    breathingStart?.addEventListener("click", startBreathing);
    breathingStop?.addEventListener("click", stopBreathing);

    // Initial breathing state
    if (breathingStop) {
        breathingStop.disabled = true;
    }

    // ==========================================
    // MINDFULNESS TIMER
    // ==========================================

    const timerValue = document.getElementById("timer-value");
    const timerStatus = document.getElementById("timer-status");

    const timerOptions = document.querySelectorAll(".timer-option");

    const timerStart = document.getElementById("timer-start");
    const timerReset = document.getElementById("timer-reset");

    let selectedMinutes = 5;
    let timerRemaining = selectedMinutes * 60;

    let timerInterval = null;
    let timerRunning = false;

    // Format timer
    const formatTimer = (seconds) => {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;

        return `${String(minutes).padStart(2, "0")}:${String(
            remainingSeconds
        ).padStart(2, "0")}`;
    };

    // Update timer display
    const updateTimerDisplay = () => {
        if (timerValue) {
            timerValue.textContent = formatTimer(timerRemaining);
        }
    };

    // Update timer button
    const updateTimerButton = (mode) => {
        if (!timerStart) return;

        if (mode === "running") {
            timerStart.innerHTML = `
                <i data-lucide="pause"></i>
                Pause Session
            `;
        } else {
            timerStart.innerHTML = `
                <i data-lucide="play"></i>
                ${mode === "resume" ? "Resume Session" : "Start Session"}
            `;
        }

        refreshIcons();
    };

    // Stop meditation timer
    const stopMeditationTimer = (completed = false) => {
        clearInterval(timerInterval);

        timerInterval = null;
        timerRunning = false;

        if (timerStatus) {
            timerStatus.textContent = completed
                ? "SESSION COMPLETED"
                : "READY TO BEGIN";
        }

        updateTimerButton("start");
    };

    // Start meditation timer
    const startMeditationTimer = () => {
        if (timerRunning || timerRemaining <= 0) return;

        timerRunning = true;

        if (timerStatus) {
            timerStatus.textContent = "TAKE A MOMENT FOR YOURSELF";
        }

        updateTimerButton("running");

        timerInterval = setInterval(() => {
            timerRemaining--;

            updateTimerDisplay();

            if (timerRemaining <= 0) {
                timerRemaining = 0;

                updateTimerDisplay();
                stopMeditationTimer(true);
            }

        }, 1000);
    };

    // Reset meditation timer
    const resetMeditationTimer = () => {
        clearInterval(timerInterval);

        timerInterval = null;
        timerRunning = false;

        timerRemaining = selectedMinutes * 60;

        updateTimerDisplay();

        if (timerStatus) {
            timerStatus.textContent = "READY TO BEGIN";
        }

        updateTimerButton("start");
    };

    // Select timer duration
    timerOptions.forEach((option) => {
        option.addEventListener("click", () => {
            if (timerRunning) return;

            const minutes = Number(option.dataset.minutes);

            if (![5, 10, 15, 20].includes(minutes)) return;

            selectedMinutes = minutes;

            timerOptions.forEach((button) => {
                button.classList.toggle(
                    "active",
                    button === option
                );
            });

            resetMeditationTimer();
        });
    });

    // Start / Pause / Resume
    timerStart?.addEventListener("click", () => {

        if (timerRunning) {
            clearInterval(timerInterval);

            timerInterval = null;
            timerRunning = false;

            if (timerStatus) {
                timerStatus.textContent = "SESSION PAUSED";
            }

            updateTimerButton("resume");

            return;
        }

        if (timerRemaining <= 0) {
            resetMeditationTimer();
        }

        startMeditationTimer();
    });

    // Reset
    timerReset?.addEventListener("click", resetMeditationTimer);

    updateTimerDisplay();

    // ==========================================
    // DAILY JOURNAL
    // ==========================================

    const journalForm = document.getElementById("journal-form");

    const journalDate = document.getElementById("journal-date");
    const journalTitle = document.getElementById("journal-title");
    const journalContent = document.getElementById("journal-content");

    const journalCharCount = document.getElementById(
        "journal-char-count"
    );

    const journalHistory = document.getElementById("journal-history");
    const journalCount = document.getElementById("journal-count");

    // Set default journal date
    if (journalDate && !journalDate.value) {
        journalDate.value = getLocalDate();
    }

    // Render journal history
    const renderJournalHistory = () => {
        if (!journalHistory || !journalCount) return;

        const entries = getStorage(JOURNAL_KEY).sort(
            (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
        );

        journalCount.textContent = entries.length;

        if (entries.length === 0) {
            journalHistory.innerHTML = `
                <div class="mindfulness-empty-state">

                    <div class="mindfulness-empty-icon">
                        <i data-lucide="book-open"></i>
                    </div>

                    <strong>No journal entries yet</strong>

                    <p>
                        Your thoughts and reflections will appear here.
                    </p>

                </div>
            `;

            refreshIcons();
            return;
        }

        journalHistory.innerHTML = entries.slice(0, 10).map((entry) => {

            return `
                <article class="journal-history-entry">

                    <div class="journal-history-icon">
                        <i data-lucide="notebook-pen"></i>
                    </div>

                    <div class="journal-history-info">

                        <strong>
                            ${escapeHTML(entry.title)}
                        </strong>

                        <p>
                            ${escapeHTML(entry.content)}
                        </p>

                        <small>
                            ${formatDate(entry.date)}
                        </small>

                    </div>

                    <button
                        type="button"
                        class="mindfulness-delete"
                        data-delete-journal="${escapeHTML(entry.id)}"
                        aria-label="Delete journal entry"
                        title="Delete entry"
                    >
                        <i data-lucide="trash-2"></i>
                    </button>

                </article>
            `;

        }).join("");

        refreshIcons();
    };

    // Journal character counter
    journalContent?.addEventListener("input", () => {
        if (journalCharCount) {
            journalCharCount.textContent =
                journalContent.value.length;
        }
    });

    // Save journal
    journalForm?.addEventListener("submit", (event) => {
        event.preventDefault();

        const title = journalTitle?.value.trim() || "";
        const content = journalContent?.value.trim() || "";
        const date = journalDate?.value || getLocalDate();

        if (!title || !content) {
            alert("Isi judul dan cerita jurnal kamu terlebih dahulu.");
            return;
        }

        if (content.length > 2000) {
            alert("Isi jurnal maksimal 2000 karakter.");
            return;
        }

        const entries = getStorage(JOURNAL_KEY);

        const newEntry = {
            id: createId(),
            date,
            title,
            content,
            createdAt: Date.now()
        };

        entries.unshift(newEntry);

        if (!saveStorage(JOURNAL_KEY, entries)) return;

        journalForm.reset();

        if (journalDate) {
            journalDate.value = getLocalDate();
        }

        if (journalCharCount) {
            journalCharCount.textContent = "0";
        }

        renderJournalHistory();

        alert("Journal entry berhasil disimpan. 💜");
    });

    // Delete journal
    journalHistory?.addEventListener("click", (event) => {

        const deleteButton = event.target.closest(
            "[data-delete-journal]"
        );

        if (!deleteButton) return;

        const id = deleteButton.dataset.deleteJournal;

        const confirmed = confirm(
            "Yakin ingin menghapus journal entry ini?"
        );

        if (!confirmed) return;

        const entries = getStorage(JOURNAL_KEY).filter(
            (entry) => entry.id !== id
        );

        if (!saveStorage(JOURNAL_KEY, entries)) return;

        renderJournalHistory();
    });

    // ==========================================
    // INITIAL RENDER
    // ==========================================

    renderMoodHistory();
    renderJournalHistory();

    updateBreathingDisplay();
    updateTimerDisplay();

    refreshIcons();

    // ==========================================
    // CLEANUP
    // ==========================================

    window.addEventListener("pagehide", () => {
        clearInterval(breathingInterval);
        clearInterval(timerInterval);
    });

});
