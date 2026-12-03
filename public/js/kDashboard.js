console.log("kDashboard.js loaded (AJAX Parsing Version)");

let chartLabels = window.chartLabels || [];
let chartData = window.chartData || [];
let recentTransactions = window.recentTransactions || [];
let allTransactions = window.allTransactions || [];
let currentPeriod = window.currentPeriod || "daily";

let chartInstance = null;

function escapeHtml(text) {
    if (!text) return "";
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

function getXAxisTitle() {
    switch (currentPeriod) {
        case "weekly":
            return "Minggu Ke-";
        case "monthly":
            return "Bulan";
        default:
            return "Tanggal";
    }
}

function updatePeriodText() {
    const periodText = document.getElementById("periodText");
    if (!periodText) return;

    switch (currentPeriod) {
        case "weekly":
            periodText.innerHTML = "Periode: 6 Minggu Terakhir";
            break;
        case "monthly":
            periodText.innerHTML = "Periode: 12 Bulan Terakhir";
            break;
        default:
            periodText.innerHTML = "Periode: 7 Hari Terakhir";
    }
}

function initMainChart() {
    const canvas = document.getElementById("wasteChart");
    if (!canvas) {
        console.error("Canvas wasteChart tidak ditemukan!");
        return;
    }

    const ctx = canvas.getContext("2d");

    if (!chartLabels || chartLabels.length === 0) {
        ctx.font = "14px Arial";
        ctx.fillStyle = "#999";
        ctx.textAlign = "center";
        ctx.fillText(
            "Belum ada data transaksi",
            canvas.width / 2,
            canvas.height / 2,
        );
        return;
    }

    if (chartInstance) {
        chartInstance.destroy();
    }

    chartInstance = new Chart(ctx, {
        type: "line",
        data: {
            labels: chartLabels,
            datasets: [
                {
                    label: "Transaksi",
                    data: chartData,
                    borderColor: "#2e7d64",
                    backgroundColor: "rgba(46, 125, 100, 0.1)",
                    borderWidth: 3,
                    tension: 0.3,
                    fill: true,
                    pointBackgroundColor: "#2e7d64",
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
                            return (
                                label +
                                ": " +
                                value.toLocaleString("id-ID") +
                                " transaksi"
                            );
                        },
                    },
                },
                legend: {
                    position: "top",
                },
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: "#e9edf2" },
                    title: {
                        display: true,
                        text: "Jumlah Transaksi",
                        color: "#5f7c8b",
                    },
                    ticks: {
                        stepSize: 1,
                        precision: 0,
                    },
                },
                x: {
                    grid: { display: false },
                    title: {
                        display: true,
                        text: getXAxisTitle(),
                        color: "#5f7c8b",
                    },
                },
            },
        },
    });
}

// ✅ RIWAYAT TERBARU (KOPMA)
function renderHistoryTable() {
    const tbody = document.getElementById("historyBody");
    if (!tbody) return;

    tbody.innerHTML = "";

    if (!recentTransactions || recentTransactions.length === 0) {
        tbody.innerHTML =
            '<tr><td colspan="5" style="text-align: center;">Belum ada transaksi</td></tr>';
        return;
    }

    recentTransactions.forEach((item) => {
        const row = tbody.insertRow();

        let tanggalSaja = item.tanggal_transaksi || "-";
        let jamSaja = "00:00";

        if (tanggalSaja && tanggalSaja.includes("-")) {
            const dateObj = new Date(tanggalSaja);
            tanggalSaja = dateObj.toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
            });
        }
        if (item.jam_transaksi) {
            jamSaja = item.jam_transaksi.substring(0, 5);
        }

        row.insertCell(0).innerHTML = `
            <div style="font-weight: 400;">${tanggalSaja}</div>
            <small style="color:#999;">${jamSaja}</small>
        `;
        row.cells[0].style.textAlign = "center";

        let rewardNames = "-";
        if (item.rewards && item.rewards.length > 0) {
            rewardNames = item.rewards.map((r) => r.nama_reward).join(", ");
        }
        row.insertCell(1).innerHTML =
            `<strong style="color:#2e7d64;">${escapeHtml(rewardNames)}</strong>`;
        row.cells[1].style.textAlign = "center";

        row.insertCell(2).innerHTML =
            `<span style="color:#e9c46a; font-weight:600;">${Number(item.poin_transaksi).toLocaleString("id-ID")} poin</span>`;
        row.cells[2].style.textAlign = "center";

        if (item.status_transaksi == 0) {
            row.insertCell(3).innerHTML =
                `<span class="status-badge-pending"><i class="fas fa-clock"></i> Pending</span>`;
        } else {
            row.insertCell(3).innerHTML =
                `<span class="status-badge-approved"><i class="fas fa-check-circle"></i> Disetujui</span>`;
        }
        row.cells[3].style.textAlign = "center";

        const btn = document.createElement("button");
        btn.className = "detail-btn";
        btn.textContent = "Lihat detail";
        btn.dataset.id = item.id_transaksi;
        btn.onclick = function () {
            openDetailModal(item.id_transaksi);
        };
        row.insertCell(4).appendChild(btn);
        row.cells[4].style.textAlign = "center";
    });
}

// ✅ SEMUA RIWAYAT (MODAL KOPMA)
function renderFullHistoryTable() {
    const tbody = document.getElementById("fullHistoryBody");
    if (!tbody) return;

    tbody.innerHTML = "";

    if (!allTransactions || allTransactions.length === 0) {
        tbody.innerHTML =
            '<tr><td colspan="5" style="text-align: center;">Belum ada transaksi</td></tr>';
        return;
    }

    allTransactions.forEach((item) => {
        const row = tbody.insertRow();

        let tanggalSaja = item.tanggal_transaksi || "-";
        let jamSaja = "00:00";

        if (tanggalSaja && tanggalSaja.includes("-")) {
            const dateObj = new Date(tanggalSaja);
            tanggalSaja = dateObj.toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
            });
        }
        if (item.jam_transaksi) {
            jamSaja = item.jam_transaksi.substring(0, 5);
        }

        row.insertCell(0).innerHTML = `
            <div style="font-weight: 400;">${tanggalSaja}</div>
            <small style="color:#999;">${jamSaja}</small>
        `;
        row.cells[0].style.textAlign = "center";

        let rewardNames = "-";
        if (item.rewards && item.rewards.length > 0) {
            rewardNames = item.rewards.map((r) => r.nama_reward).join(", ");
        }
        row.insertCell(1).innerHTML =
            `<strong style="color:#2e7d64;">${escapeHtml(rewardNames)}</strong>`;
        row.cells[1].style.textAlign = "center";

        row.insertCell(2).innerHTML =
            `<span style="color:#e9c46a; font-weight:600;">${Number(item.poin_transaksi).toLocaleString("id-ID")} poin</span>`;
        row.cells[2].style.textAlign = "center";

        if (item.status_transaksi == 0) {
            row.insertCell(3).innerHTML =
                `<span class="status-badge-pending"><i class="fas fa-clock"></i> Pending</span>`;
        } else {
            row.insertCell(3).innerHTML =
                `<span class="status-badge-approved"><i class="fas fa-check-circle"></i> Disetujui</span>`;
        }
        row.cells[3].style.textAlign = "center";

        const btn = document.createElement("button");
        btn.className = "detail-btn";
        btn.textContent = "Lihat detail";
        btn.dataset.id = item.id_transaksi;
        btn.onclick = function () {
            openDetailModal(item.id_transaksi);
        };
        row.insertCell(4).appendChild(btn);
        row.cells[4].style.textAlign = "center";
    });
}

function openDetailModal(id) {
    const allData = [...(recentTransactions || []), ...(allTransactions || [])];
    const transaction = allData.find(function (t) {
        return t.id_transaksi == id;
    });

    if (!transaction) {
        alert("Data transaksi tidak ditemukan");
        return;
    }

    document.getElementById("detailId").innerText =
        transaction.id_transaksi || "-";

    let tanggalSaja = transaction.tanggal_transaksi || "-";
    let jamSaja = "00:00";
    if (tanggalSaja && tanggalSaja.includes("-")) {
        const dateObj = new Date(tanggalSaja);
        tanggalSaja = dateObj.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    }
    if (transaction.jam_transaksi) {
        jamSaja = transaction.jam_transaksi.substring(0, 5);
    }

    document.getElementById("detailTanggal").innerText =
        `${tanggalSaja} | ${jamSaja}`;
    document.getElementById("detailNama").innerText =
        transaction.user && transaction.user.nama ? transaction.user.nama : "-";

    let rewardNames = "";
    if (transaction.rewards && transaction.rewards.length > 0) {
        rewardNames = transaction.rewards
            .map(function (r) {
                return r.nama_reward;
            })
            .join(", ");
    } else {
        rewardNames = "-";
    }
    document.getElementById("detailReward").innerText = rewardNames;
    document.getElementById("detailPoin").innerText =
        Number(transaction.poin_transaksi).toLocaleString("id-ID") + " poin";

    const statusSpan = document.getElementById("detailStatus");
    if (transaction.status_transaksi == 0) {
        statusSpan.innerHTML = `<span class="status-badge-pending"><i class="fas fa-clock"></i> Pending</span>`;
    } else {
        statusSpan.innerHTML = `<span class="status-badge-approved"><i class="fas fa-check-circle"></i> Disetujui</span>`;
    }

    document.getElementById("detailTransaksiModal").style.display = "block";
    document.body.style.overflow = "hidden";
}

function closeDetailModal() {
    document.getElementById("detailTransaksiModal").style.display = "none";
    document.body.style.overflow = "";
}

function openFullHistoryModal() {
    renderFullHistoryTable();
    const fullHistoryModal = document.getElementById("fullHistoryModal");
    if (fullHistoryModal) fullHistoryModal.style.display = "block";
    document.body.style.overflow = "hidden";
}

function closeFullHistoryModal() {
    const fullHistoryModal = document.getElementById("fullHistoryModal");
    if (fullHistoryModal) fullHistoryModal.style.display = "none";
    document.body.style.overflow = "";
}

// ✅ FUNGSI AJAX: TANPA REFRESH DENGAN PARSING HTML + DEBUG LOG
function loadChartByPeriod(period) {
    const periodText = document.getElementById("periodText");
    if (periodText) periodText.innerHTML = "Memuat data...";

    fetch(`/kDashboard?period=${period}`)
        .then((response) => response.text())
        .then((html) => {
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, "text/html");

            const scripts = doc.querySelectorAll("script");
            let newLabels = null;
            let newData = null;

            scripts.forEach((script) => {
                if (script.innerHTML.includes("window.chartLabels")) {
                    const matchLabels = script.innerHTML.match(
                        /window\.chartLabels\s*=\s*(.*?);/,
                    );
                    const matchData = script.innerHTML.match(
                        /window\.chartData\s*=\s*(.*?);/,
                    );

                    if (matchLabels) {
                        try {
                            newLabels = JSON.parse(matchLabels[1]);
                        } catch (e) {
                            console.error("Gagal parse labels:", e);
                        }
                    }
                    if (matchData) {
                        try {
                            newData = JSON.parse(matchData[1]);
                        } catch (e) {
                            console.error("Gagal parse data:", e);
                        }
                    }
                }
            });

            // Log untuk mengecek apakah data dari server masuk
            console.log(
                `[DEBUG] Periode: ${period}`,
                "Labels:",
                newLabels,
                "Data:",
                newData,
            );

            if (chartInstance && newLabels && newData) {
                chartInstance.data.labels = newLabels;
                chartInstance.data.datasets[0].data = newData;

                currentPeriod = period;

                if (chartInstance.options.scales.x.title) {
                    chartInstance.options.scales.x.title.text = getXAxisTitle();
                }

                chartInstance.update();
            } else {
                console.warn("Data tidak valid atau ChartInstance belum siap.");
            }

            updatePeriodText();

            document
                .querySelectorAll(".period-btn")
                .forEach((btn) => btn.classList.remove("active"));
            const activeBtn = document.querySelector(
                `.period-btn[data-period="${period}"]`,
            );
            if (activeBtn) activeBtn.classList.add("active");
        })
        .catch((error) => {
            console.error("Gagal memuat data grafik:", error);
            if (periodText) periodText.innerHTML = "Gagal memuat data.";
            window.location.href = `/kDashboard?period=${period}`;
        });
}

function initEventListeners() {
    const lihatSemuaBtn = document.getElementById("lihatSemuaRiwayatBtn");
    if (lihatSemuaBtn) {
        lihatSemuaBtn.onclick = openFullHistoryModal;
    }
    const fullHistoryClose = document.querySelector(".full-history-close");
    if (fullHistoryClose) {
        fullHistoryClose.onclick = closeFullHistoryModal;
    }
    const modalCloseDetail = document.querySelector(".modal-close-detail");
    const closeDetailBtn = document.querySelector(".close-detail-btn");

    if (modalCloseDetail) {
        modalCloseDetail.onclick = closeDetailModal;
    }

    if (closeDetailBtn) {
        closeDetailBtn.onclick = closeDetailModal;
    }

    document.querySelectorAll(".period-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
            const period = this.dataset.period;
            loadChartByPeriod(period);
        });
    });

    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", function (e) {
            e.preventDefault();
            fetch("/logout", {
                method: "POST",
                headers: {
                    "X-CSRF-TOKEN": document
                        .querySelector('meta[name="csrf-token"]')
                        .getAttribute("content"),
                },
            }).then(() => (window.location.href = "/login"));
        });
    }

    document.querySelectorAll(".verify-btn").forEach((btn) => {
        btn.addEventListener("click", function () {
            const id = this.dataset.id;
            if (confirm("Verifikasi transaksi ini?")) {
                fetch(`/api/transaksi/${id}/approve`, {
                    method: "PUT",
                    headers: {
                        "X-CSRF-TOKEN": document
                            .querySelector('meta[name="csrf-token"]')
                            .getAttribute("content"),
                    },
                }).then(() => location.reload());
            }
        });
    });

    window.onclick = function (e) {
        const fullHistoryModal = document.getElementById("fullHistoryModal");
        const detailModal = document.getElementById("detailTransaksiModal");

        if (e.target === fullHistoryModal) {
            closeFullHistoryModal();
        }
        if (e.target === detailModal) {
            closeDetailModal();
        }
    };
}

function init() {
    updatePeriodText();
    initMainChart();
    renderHistoryTable();
    initEventListeners();
}

document.addEventListener("DOMContentLoaded", init);
