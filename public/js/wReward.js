let totalPoin = window.userData?.poin || 0;
let selectedReward = null;
let selectedQuantity = 1;
let currentCategoryFilter = "all";
let currentHistoryFilter = "all";
let rewardsData = [];
let formattedRewards = [];

let userExchangeHistory = [];
let fullHistoryData = [];

function showNotification(message, type = "success") {
    const notification = document.createElement("div");
    notification.className = `notification notification-${type}`;

    let icon = "fa-check-circle";
    if (type === "error") icon = "fa-exclamation-circle";
    if (type === "info") icon = "fa-info-circle";

    notification.innerHTML = `<i class="fas ${icon}"></i><span>${message}</span>`;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = "slideOutRight 0.3s ease";
        setTimeout(() => notification.remove(), 300);
    }, 4000);
}

function loadDataFromWindow() {
    if (window.rewardsData && window.rewardsData.length > 0) {
        rewardsData = window.rewardsData;
        formatRewards();
        renderRewards();
    } else {
        fetchRewardsFromServer();
    }
}

async function fetchRewardsFromServer() {
    try {
        const response = await fetch("/api/reward/all");
        const data = await response.json();

        if (data.success && data.data && data.data.length > 0) {
            rewardsData = data.data;
        } else {
            rewardsData = [];
            showNotification("Belum ada reward yang tersedia", "info");
        }

        formatRewards();
        renderRewards();
    } catch (error) {
        console.error("Error fetching rewards:", error);
        rewardsData = [];
        showNotification("Gagal memuat data reward", "error");
        formatRewards();
        renderRewards();
    }
}

function formatRewards() {
    if (!rewardsData || rewardsData.length === 0) {
        formattedRewards = [];
        return;
    }

    formattedRewards = rewardsData.map((item) => ({
        id: Number(item.id_reward || item.id),
        name: item.nama_reward || item.name,
        points: Number(item.poin_dibutuhkan || item.points),
        stock: Number(item.stok || item.stock),
        category: item.jenis_reward || item.kategori || item.category,
        desc: item.deskripsi || item.desc,
        gambar: item.gambar_reward,
    }));
}

function updatePoinDisplay() {
    const rewardPoinDisplay = document.getElementById("rewardPoinDisplay");
    if (rewardPoinDisplay) {
        rewardPoinDisplay.innerText = totalPoin.toLocaleString("id-ID");
    }
}

// ========== RIWAYAT PENUKARAN TERBARU (TABEL BIASA) ==========
async function fetchExchangeHistory() {
    try {
        const response = await fetch("/api/user/exchange-history");
        const data = await response.json();

        if (data.success && data.data.length > 0) {
            userExchangeHistory = data.data.map((item) => ({
                id: item.id,
                tanggal: item.tanggal,
                jam: item.jam,
                reward: item.reward,
                jumlah: item.jumlah,
                totalPoin: item.total_poin,
                status: item.status,
            }));
        } else {
            userExchangeHistory = [];
        }

        renderUserExchangeHistory();
    } catch (error) {
        console.error("Error fetching history:", error);
        userExchangeHistory = [];
        renderUserExchangeHistory();
    }
}

// ========== SEMUA RIWAYAT (MODAL) ==========
async function fetchAllHistoryReward() {
    try {
        const response = await fetch("/api/history/reward/all");
        const data = await response.json();

        if (data.success && data.data && data.data.length > 0) {
            // Mapping data ke format tabel
            fullHistoryData = data.data.map((item) => {
                let tanggalSaja = item.tanggal;
                let jamSaja = "00:00";

                if (item.tanggal && item.tanggal.includes(",")) {
                    const parts = item.tanggal.split(", ");
                    tanggalSaja = parts[0];
                    jamSaja = parts[1];
                } else if (item.jam) {
                    jamSaja = item.jam;
                }

                let statusText = "Pending";
                if (
                    item.status === 1 ||
                    item.status === "disetujui" ||
                    item.status === "approved"
                ) {
                    statusText = "Disetujui";
                }

                return {
                    tanggal: tanggalSaja,
                    jam: jamSaja,
                    reward: item.reward || "Penukaran Poin",
                    jumlah: item.jumlah || 1,
                    totalPoin: item.total_poin || 0,
                    status: statusText,
                };
            });
        } else {
            fullHistoryData = [];
        }

        return fullHistoryData;
    } catch (error) {
        console.error("Error fetching all history:", error);
        fullHistoryData = [];
        return [];
    }
}

// ========== RENDER SEMUA RIWAYAT (MODAL) ==========
function renderFullHistoryModal() {
    const tbody = document.getElementById("fullHistoryBody");
    if (!tbody) return;

    tbody.innerHTML = "";

    if (!fullHistoryData || fullHistoryData.length === 0) {
        tbody.innerHTML =
            '<tr><td colspan="5" style="text-align:center;">Belum ada riwayat penukaran</td></tr>';
        return;
    }

    // ✅ SORTING: Memastikan urutan di modal selalu dari yang terbaru
    fullHistoryData.sort((a, b) => {
        // Menggabungkan tanggal dan jam untuk dibandingkan
        const dateA = new Date(`${a.tanggal} ${a.jam}`);
        const dateB = new Date(`${b.tanggal} ${b.jam}`);

        // Jika parsing Date gagal (misal format tanggal aneh), fallback ke perbandingan string
        if (isNaN(dateA.getTime()) || isNaN(dateB.getTime())) {
            return (
                b.tanggal.localeCompare(a.tanggal) || b.jam.localeCompare(a.jam)
            );
        }

        return dateB - dateA; // Urutkan Descending (Terbaru di atas)
    });

    fullHistoryData.forEach((item) => {
        const row = tbody.insertRow();

        row.insertCell(0).innerHTML = `
            <div>${item.tanggal}</div>
            <small style="color:#999;">${item.jam}</small>
        `;
        row.insertCell(1).innerHTML =
            `<strong style="color:#2e7d64;">${item.reward}</strong>`;
        row.insertCell(2).innerHTML = `${item.jumlah} x`;
        row.insertCell(3).innerHTML =
            `<span style="color:#e9c46a; font-weight:600;">${item.totalPoin.toLocaleString("id-ID")} poin</span>`;

        if (item.status === "Pending") {
            row.insertCell(4).innerHTML =
                `<span class="status-badge-pending"><i class="fas fa-clock"></i> Pending</span>`;
        } else if (item.status === "Disetujui") {
            row.insertCell(4).innerHTML =
                `<span class="status-badge-approved"><i class="fas fa-check-circle"></i> Disetujui</span>`;
        } else {
            row.insertCell(4).innerHTML = `<span>${item.status}</span>`;
        }
    });
}

// ========== OPEN / CLOSE MODAL ==========
async function openFullHistoryModal() {
    const modal = document.getElementById("fullHistoryModal");
    if (!modal) return;

    modal.style.display = "block";
    document.body.style.overflow = "hidden";

    const tbody = document.getElementById("fullHistoryBody");
    if (tbody) {
        tbody.innerHTML =
            '<tr><td colspan="5" style="text-align:center;"><i class="fas fa-spinner fa-spin"></i> Memuat data...</td></tr>';
    }

    await fetchAllHistoryReward();
    renderFullHistoryModal();
}

function closeFullHistoryModal() {
    const modal = document.getElementById("fullHistoryModal");
    if (modal) {
        modal.style.display = "none";
        document.body.style.overflow = "";
    }
}

// ========== RENDER RIWAYAT TERBARU (DASHBOARD) ==========
function renderUserExchangeHistory() {
    const tbody = document.getElementById("exchangeHistoryBody");
    if (!tbody) return;

    let filteredData = userExchangeHistory;

    if (currentHistoryFilter !== "all") {
        filteredData = userExchangeHistory.filter((item) => {
            if (currentHistoryFilter === "approved") {
                return (
                    item.status === "approved" || item.status === "disetujui"
                );
            }
            return item.status === currentHistoryFilter;
        });
    }

    tbody.innerHTML = "";

    if (filteredData.length === 0) {
        tbody.innerHTML =
            '<tr><td colspan="5" style="text-align:center;">Belum ada riwayat penukaran</td></tr>';
        return;
    }

    filteredData.forEach((item) => {
        const row = tbody.insertRow();
        row.insertCell(0).innerHTML = `
            <div>${item.tanggal}</div>
            <small style="color:#999;">${item.jam || "00:00"}</small>
        `;
        row.insertCell(1).innerHTML =
            `<strong style="color:#2e7d64;">${item.reward}</strong>`;
        row.insertCell(2).innerHTML = `${item.jumlah} x`;
        row.insertCell(3).innerHTML =
            `<span style="color:#e9c46a; font-weight:600;">${item.totalPoin.toLocaleString()} poin</span>`;

        if (item.status === "pending") {
            row.insertCell(4).innerHTML =
                `<span class="status-badge-pending"><i class="fas fa-clock"></i> Menunggu Verifikasi</span>`;
        } else if (item.status === "approved" || item.status === "disetujui") {
            row.insertCell(4).innerHTML =
                `<span class="status-badge-approved"><i class="fas fa-check-circle"></i> Disetujui</span>`;
        } else {
            row.insertCell(4).innerHTML =
                `<span class="status-badge-pending">${item.status}</span>`;
        }
    });
}

// ========== RENDER REWARD ==========
function renderRewards() {
    const container = document.getElementById("rewardItemsContainer");
    if (!container) return;

    let filteredRewards = formattedRewards;

    if (currentCategoryFilter !== "all") {
        filteredRewards = formattedRewards.filter((reward) => {
            return reward.category === currentCategoryFilter;
        });
    }

    container.innerHTML = "";

    if (filteredRewards.length === 0) {
        container.innerHTML =
            '<div style="text-align:center; padding:40px;">Belum ada reward tersedia untuk kategori ini</div>';
        return;
    }

    filteredRewards.forEach((reward) => {
        const stock = Number(reward.stock) || 0;
        const points = Number(reward.points) || 0;
        const name = reward.name || "Reward";
        const category = reward.category || "barang";
        const desc = reward.desc || "";

        const isLowStock = stock > 0 && stock <= 5;
        const isOutOfStock = stock <= 0;
        const stockDisplay = isOutOfStock ? "Habis" : `${stock} tersisa`;

        let stockClass = "";
        if (isOutOfStock) {
            stockClass = "out-of-stock";
        } else if (isLowStock) {
            stockClass = "low-stock";
        }

        let categoryClass = "";
        let iconName = "";
        let categoryDisplay = "";

        if (category === "makanan") {
            categoryClass = "food";
            iconName = "fa-utensils";
            categoryDisplay = "Makanan";
        } else if (category === "minuman") {
            categoryClass = "drink";
            iconName = "fa-mug-hot";
            categoryDisplay = "Minuman";
        } else {
            categoryClass = "goods";
            iconName = "fa-box";
            categoryDisplay = "Barang";
        }

        const hasImage = reward.gambar && reward.gambar !== "default.jpg";
        const iconHtml = hasImage
            ? `<img src="/storage/rewards/${reward.gambar}" alt="${name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 20px;">`
            : `<i class="fas ${iconName}"></i>`;

        const rewardDiv = document.createElement("div");
        rewardDiv.className = "reward-item";
        rewardDiv.setAttribute("data-id", reward.id);

        rewardDiv.innerHTML = `
            <div class="reward-info">
                <div class="reward-icon ${categoryClass}">
                    ${iconHtml}
                </div>
                <div class="reward-details">
                    <h4>${name}</h4>
                    <p>Kategori: ${categoryDisplay} ${desc ? "- " + desc : ""}</p>
                </div>
            </div>
            <div class="reward-stock ${stockClass}">
                <i class="fas fa-boxes"></i>
                <span>Stok: ${stockDisplay}</span>
            </div>
            <div class="reward-price">
                <i class="fas fa-star"></i> ${points.toLocaleString()} poin/unit
            </div>
            <div class="exchange-control">
                <div class="quantity-selector">
                    <button class="qty-minus" data-id="${reward.id}" ${isOutOfStock ? "disabled" : ""}>-</button>
                    <span id="qty-${reward.id}">1</span>
                    <button class="qty-plus" data-id="${reward.id}" ${isOutOfStock ? "disabled" : ""}>+</button>
                </div>
                <div class="total-points">
                    Total: <strong id="total-${reward.id}">${points.toLocaleString()}</strong> poin
                </div>
                <button class="exchange-btn" data-id="${reward.id}" ${isOutOfStock ? "disabled" : ""}>
                    <i class="fas fa-exchange-alt"></i> Tukar
                </button>
            </div>
        `;
        container.appendChild(rewardDiv);
    });

    filteredRewards.forEach((reward) => {
        const stock = Number(reward.stock) || 0;
        const points = Number(reward.points) || 0;

        const minusBtn = document.querySelector(
            `.qty-minus[data-id="${reward.id}"]`,
        );
        const plusBtn = document.querySelector(
            `.qty-plus[data-id="${reward.id}"]`,
        );
        const qtySpan = document.getElementById(`qty-${reward.id}`);
        const totalSpan = document.getElementById(`total-${reward.id}`);

        if (minusBtn) {
            minusBtn.addEventListener("click", () => {
                let currentQty = parseInt(qtySpan.innerText);
                if (currentQty > 1) {
                    currentQty--;
                    qtySpan.innerText = currentQty;
                    totalSpan.innerText = (
                        points * currentQty
                    ).toLocaleString();
                }
            });
        }

        if (plusBtn) {
            plusBtn.addEventListener("click", () => {
                let currentQty = parseInt(qtySpan.innerText);
                if (currentQty < stock) {
                    currentQty++;
                    qtySpan.innerText = currentQty;
                    totalSpan.innerText = (
                        points * currentQty
                    ).toLocaleString();
                } else {
                    if (stock <= 0) {
                        showNotification(`⚠️ Stok reward habis!`, "error");
                    } else {
                        showNotification(
                            `⚠️ Stok maksimal ${stock} item!`,
                            "error",
                        );
                    }
                }
            });
        }
    });

    const exchangeBtns = document.querySelectorAll(".exchange-btn");
    exchangeBtns.forEach((btn) => {
        btn.removeEventListener("click", handleExchangeClick);
        btn.addEventListener("click", handleExchangeClick);
    });
}

function handleExchangeClick(e) {
    const btn = e.currentTarget;
    const id = Number(btn.dataset.id);
    const reward = formattedRewards.find((r) => r.id === id);

    if (!reward) {
        showNotification("Reward tidak ditemukan!", "error");
        return;
    }

    const qtySpan = document.getElementById(`qty-${reward.id}`);
    const quantity = parseInt(qtySpan.innerText);

    if (reward.stock <= 0) {
        showNotification(`❌ Stok reward habis!`, "error");
        return;
    }

    if (reward.stock < quantity) {
        showNotification(
            `❌ Stok tidak mencukupi! Tersedia ${reward.stock} item.`,
            "error",
        );
        return;
    }

    const totalPointsNeeded = reward.points * quantity;

    if (totalPoin >= totalPointsNeeded) {
        selectedReward = reward;
        selectedQuantity = quantity;

        const confirmMessage = document.getElementById("confirmMessage");
        if (confirmMessage) {
            confirmMessage.innerHTML = `
                Anda akan menukarkan <strong>${quantity}x ${reward.name}</strong><br>
                Total poin yang dibutuhkan: <strong style="color:#e9c46a;">${totalPointsNeeded.toLocaleString()} poin</strong><br>
                Stok setelah ditukar: <strong>${reward.stock - quantity}</strong>
            `;
        }

        const modal = document.getElementById("confirmModal");
        if (modal) {
            modal.style.display = "block";
            document.body.style.overflow = "hidden";
        }
    } else {
        showNotification(
            `❌ Poin tidak mencukupi! Butuh ${totalPointsNeeded.toLocaleString()} poin, Anda memiliki ${totalPoin.toLocaleString()} poin.`,
            "error",
        );
    }
}

async function processExchange() {
    if (selectedReward && selectedQuantity) {
        const totalPointsNeeded = selectedReward.points * selectedQuantity;

        const confirmBtn = document.getElementById("confirmExchangeBtn");
        const originalText = confirmBtn.innerHTML;
        confirmBtn.innerHTML =
            '<i class="fas fa-spinner fa-spin"></i> Memproses...';
        confirmBtn.disabled = true;

        try {
            const response = await fetch("/api/exchange-reward", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                    "X-CSRF-TOKEN":
                        document
                            .querySelector('meta[name="csrf-token"]')
                            ?.getAttribute("content") || "",
                },
                body: JSON.stringify({
                    reward_id: selectedReward.id,
                    quantity: selectedQuantity,
                    total_points: totalPointsNeeded,
                }),
            });

            const data = await response.json();

            if (data.success) {
                totalPoin = data.remaining_poin;
                updatePoinDisplay();

                const rewardIndex = formattedRewards.findIndex(
                    (r) => r.id === selectedReward.id,
                );
                if (rewardIndex !== -1) {
                    formattedRewards[rewardIndex].stock = data.reward_stock;
                }

                await fetchExchangeHistory();
                renderRewards();

                showNotification(
                    `🎉 Permintaan penukaran ${selectedQuantity}x ${selectedReward.name} berhasil! Menunggu verifikasi admin.`,
                    "success",
                );
                closeConfirmModal();
            } else {
                showNotification(`❌ ${data.message}`, "error");
            }
        } catch (error) {
            console.error("Error:", error);
            showNotification(
                "❌ Terjadi kesalahan, silakan coba lagi!",
                "error",
            );
        } finally {
            confirmBtn.innerHTML = originalText;
            confirmBtn.disabled = false;
        }

        selectedReward = null;
        selectedQuantity = 1;
    }
}

function closeConfirmModal() {
    const modal = document.getElementById("confirmModal");
    if (modal) {
        modal.style.display = "none";
        document.body.style.overflow = "";
    }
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

    // Filter kategori
    const categoryBtns = document.querySelectorAll(".category-btn");
    categoryBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            categoryBtns.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");

            const btnCategory = btn.dataset.category;
            if (btnCategory === "food") {
                currentCategoryFilter = "makanan";
            } else if (btnCategory === "drink") {
                currentCategoryFilter = "minuman";
            } else if (btnCategory === "goods") {
                currentCategoryFilter = "barang";
            } else {
                currentCategoryFilter = "all";
            }

            renderRewards();
        });
    });

    // Filter status riwayat
    const filterBtns = document.querySelectorAll(".status-filter-btn");
    filterBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            filterBtns.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            currentHistoryFilter = btn.dataset.filter;
            renderUserExchangeHistory();
        });
    });

    // Tombol Lihat Semua Riwayat
    const lihatSemuaBtn = document.getElementById("lihatSemuaHistoryBtn");
    if (lihatSemuaBtn) {
        lihatSemuaBtn.addEventListener("click", openFullHistoryModal);
    }

    // Close full history modal
    const fullHistoryClose = document.querySelector(".full-history-close");
    if (fullHistoryClose) {
        fullHistoryClose.addEventListener("click", closeFullHistoryModal);
    }

    const modalClose = document.querySelector("#confirmModal .modal-close");
    const cancelConfirmBtn = document.getElementById("cancelConfirmBtn");
    const confirmExchangeBtn = document.getElementById("confirmExchangeBtn");

    if (modalClose) modalClose.addEventListener("click", closeConfirmModal);
    if (cancelConfirmBtn)
        cancelConfirmBtn.addEventListener("click", closeConfirmModal);
    if (confirmExchangeBtn)
        confirmExchangeBtn.addEventListener("click", processExchange);

    // Tutup modal saat klik di luar
    window.addEventListener("click", (e) => {
        const confirmModal = document.getElementById("confirmModal");
        if (e.target === confirmModal) closeConfirmModal();

        const fullHistoryModal = document.getElementById("fullHistoryModal");
        if (e.target === fullHistoryModal) closeFullHistoryModal();
    });
}

async function init() {
    updatePoinDisplay();

    if (window.rewardsData && window.rewardsData.length > 0) {
        rewardsData = window.rewardsData;
        formatRewards();
        renderRewards();
    } else {
        await fetchRewardsFromServer();
    }

    await fetchExchangeHistory();
    initEventListeners();
}

document.addEventListener("DOMContentLoaded", init);
