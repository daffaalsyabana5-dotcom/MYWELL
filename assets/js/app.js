document.addEventListener("DOMContentLoaded", () => {
    // Initialize Lucide icons
    if (window.lucide) {
        lucide.createIcons();
    }

    // Format current date
    const now = new Date();

    const dateOptions = {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    };

    const formattedDate = new Intl.DateTimeFormat(
        "id-ID",
        dateOptions
    ).format(now);

    const currentDate = document.getElementById("current-date");
    const welcomeDate = document.getElementById("welcome-date");

    if (currentDate) currentDate.textContent = formattedDate;
    if (welcomeDate) welcomeDate.textContent = formattedDate;
});
