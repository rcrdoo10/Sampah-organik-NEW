let currentPeriod = "weekly";
let mainChart = null;

console.log("Data from server:", window.initialData);

async function fetchChartData(period) {
    try {
        const response = await fetch(`/api/laporan/chart?period=${period}`);
        const data = await response.json();

        if (data.success) {
            updateChart(data.labels, data.botol_data, data.berat_data);

            const periodLabel = document.getElementById("periodLabel");
            if (periodLabel) {
                periodLabel.innerText = `Periode: ${data.period_label}`;
            }
        }
    } catch (error) {
        console.error("Error fetching chart data:", error);
    }
}

function updateChart(labels, botolData, beratData) {
    if (mainChart) {
        mainChart.data.labels = labels;
        mainChart.data.datasets[0].data = botolData;
        mainChart.data.datasets[1].data = beratData;
        mainChart.update();
    } else {
        createChart(labels, botolData, beratData);
    }
}

function createChart(labels, botolData, beratData) {
    const ctx = document.getElementById("wasteChart");
    if (!ctx) return;

    if (mainChart) mainChart.destroy();

    if (
        labels.length === 0 ||
        (labels.length === 1 && labels[0] === "Belum ada data")
    ) {
        labels = ["Belum ada data"];
        botolData = [0];
        beratData = [0];
    }

    mainChart = new Chart(ctx, {
        type: "line",
        data: {
            labels: labels,
            datasets: [
                {
                    label: "Botol",
                    data: botolData,
                    borderColor: "#52b788",
                    backgroundColor: "rgba(82, 183, 136, 0.1)",
                    borderWidth: 3,
                    tension: 0.3,
                    fill: true,
                    pointBackgroundColor: "#52b788",
                    pointRadius: 4,
                    pointHoverRadius: 6,
                },
                {
                    label: "Berat (kg)",
                    data: beratData,
                    borderColor: "#e9c46a",
                    backgroundColor: "rgba(233, 196, 106, 0.1)",
                    borderWidth: 3,
                    tension: 0.3,
                    fill: true,
                    pointBackgroundColor: "#e9c46a",
                    pointRadius: 4,
                    pointHoverRadius: 6,
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            interaction: { mode: "index", intersect: false },
            plugins: {
                tooltip: {
                    mode: "index",
                    intersect: false,
                    callbacks: {
                        label: function (context) {
                            let label = context.dataset.label || "";
                            let value = context.raw;
                            if (context.dataset.label === "Berat (kg)") {
                                return (
                                    label +
                                    ": " +
                                    value.toLocaleString("id-ID") +
                                    " kg"
                                );
                            }
                            return label + ": " + value.toLocaleString("id-ID");
                        },
                    },
                },
                legend: { position: "top" },
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: "#e9edf2" },
                    title: { display: true, text: "Jumlah", color: "#5f7c8b" },
                },
                x: {
                    grid: { display: false },
                    ticks: {
                        maxRotation: 45,
                        minRotation: 45,
                        autoSkip: true,
                        maxTicksLimit: 10,
                    },
                },
            },
        },
    });
}

function downloadReport() {
    const startDate = document.getElementById("startDate")?.value || "";
    const endDate = document.getElementById("endDate")?.value || "";

    const params = new URLSearchParams({
        period: currentPeriod,
        start_date: startDate,
        end_date: endDate,
    });

    showNotification("📄 Menyiapkan laporan Word...", "info");

    // ✅ Pakai /api karena route di dalam prefix('api')
    window.location.href = `/api/laporan/export-docx?${params}`;

    setTimeout(() => {
        showNotification("✅ File laporan sedang diunduh", "success");
    }, 800);
}

function showNotification(message, type = "success") {
    const notification = document.createElement("div");
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `<i class="fas ${type === "success" ? "fa-check-circle" : type === "error" ? "fa-exclamation-circle" : "fa-info-circle"}"></i><span>${message}</span>`;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = "slideOutRight 0.3s ease";
        setTimeout(() => notification.remove(), 300);
    }, 4000);
}

const navToggle = document.getElementById("navToggle");
const navigation = document.getElementById("navigation");
const overlay = document.getElementById("overlay");

function toggleNav() {
    if (navToggle) navToggle.classList.toggle("active");
    if (navigation) navigation.classList.toggle("active");
    if (overlay) overlay.classList.toggle("active");
}

function initEventListeners() {
    if (navToggle) navToggle.addEventListener("click", toggleNav);
    if (overlay) overlay.addEventListener("click", toggleNav);

    const filterBtns = document.querySelectorAll(".filter-btn");
    filterBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            filterBtns.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            currentPeriod = btn.dataset.period;
            fetchChartData(currentPeriod);
        });
    });

    const downloadBtn = document.getElementById("downloadReportBtn");
    if (downloadBtn) {
        downloadBtn.addEventListener("click", downloadReport);
    }
}

const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
        window.location.href = "/logout";
    });
}

async function init() {
    await fetchChartData("weekly");
    initEventListeners();

    window.addEventListener("resize", () => {
        if (mainChart) mainChart.resize();
    });
}

document.addEventListener("DOMContentLoaded", init);
