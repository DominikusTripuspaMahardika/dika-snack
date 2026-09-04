/* =========================================
   DIKA SNACK — ORDER HISTORY SYSTEM
========================================= */

const DIKA_ORDER_HISTORY_KEY =
    "dikaSnackOrderHistory";


/* =========================================
   STORAGE
========================================= */

function getDikaOrderHistory() {

    try {

        const data =
            localStorage.getItem(
                DIKA_ORDER_HISTORY_KEY
            );


        if (!data) {
            return [];
        }


        const parsed =
            JSON.parse(data);


        /*
         * Pastikan data riwayat berupa array.
         */

        if (!Array.isArray(parsed)) {
            return [];
        }


        return parsed;

    } catch (error) {

        console.error(
            "Gagal membaca riwayat pesanan:",
            error
        );

        return [];

    }


}


/* =========================================
   UPDATE AUTOMATIC ORDER STATUS
========================================= */

function updateDikaAutomaticOrderStatuses() {

    const history =
        getDikaOrderHistory();


    let hasChanges =
        false;


    const updatedHistory =
        history.map(order => {

            /*
             * Jangan ubah pesanan
             * yang dibatalkan.
             */

            if (
                order.status ===
                "cancelled"
            ) {
                return order;
            }


            const automaticStatus =
                getDikaAutomaticOrderStatus(
                    order
                );


            /*
             * Jika status berubah,
             * simpan status terbaru.
             */

            if (
                order.status !==
                automaticStatus
            ) {

                hasChanges =
                    true;


                return {
                    ...order,

                    status:
                        automaticStatus
                };

            }


            return order;

        });


    /*
     * Simpan hanya jika ada perubahan.
     */

    if (hasChanges) {

        saveDikaOrderHistory(
            updatedHistory
        );

    }


    return updatedHistory;

}

function saveDikaOrderHistory(history) {

    localStorage.setItem(
        DIKA_ORDER_HISTORY_KEY,
        JSON.stringify(history)
    );

}

/* =========================================
DIKA SNACK — AUTOMATIC ORDER STATUS
========================================= */

/*

* Timeline simulasi pesanan:
*
* 0 - 1 menit
* Pesanan dibuat
*
* 1 - 5 menit
* Menunggu konfirmasi
*
* 5 - 15 menit
* Pesanan dikonfirmasi
*
* 15 - 40 menit
* Sedang disiapkan
*
* 40 - 70 menit
* Siap dikirim
*
* Lebih dari 70 menit
* Selesai
  */

const DIKA_ORDER_STATUS_DURATION = {

    ORDER_CREATED:
        1 * 60 * 1000,

    WAITING_CONFIRMATION:
        5 * 60 * 1000,

    CONFIRMED:
        15 * 60 * 1000,

    PREPARING:
        40 * 60 * 1000,

    READY_TO_SHIP:
        70 * 60 * 1000


};

/* =========================================
GET AUTOMATIC ORDER STATUS
========================================= */

function getDikaAutomaticOrderStatus(order) {

    /*
     * Pesanan dibatalkan tidak boleh
     * berubah secara otomatis.
     */

    if (
        order.status === "cancelled"
    ) {

        return "cancelled";

    }


    /*
     * Ambil waktu pesanan dibuat.
     */

    const createdAt =
        new Date(
            order.createdAt
        ).getTime();


    /*
     * Jika createdAt tidak valid,
     * gunakan status sebelumnya.
     */

    if (
        Number.isNaN(createdAt)
    ) {

        return order.status || "created";

    }


    const elapsedTime =
        Date.now() - createdAt;


    /*
     * 0 - 1 menit
     */

    if (
        elapsedTime <
        DIKA_ORDER_STATUS_DURATION
            .ORDER_CREATED
    ) {

        return "created";

    }


    /*
     * 1 - 5 menit
     */

    if (
        elapsedTime <
        DIKA_ORDER_STATUS_DURATION
            .WAITING_CONFIRMATION
    ) {

        return "pending";

    }


    /*
     * 5 - 15 menit
     */

    if (
        elapsedTime <
        DIKA_ORDER_STATUS_DURATION
            .CONFIRMED
    ) {

        return "confirmed";

    }


    /*
     * 15 - 40 menit
     */

    if (
        elapsedTime <
        DIKA_ORDER_STATUS_DURATION
            .PREPARING
    ) {

        return "preparing";

    }


    /*
     * 40 - 70 menit
     */

    if (
        elapsedTime <
        DIKA_ORDER_STATUS_DURATION
            .READY_TO_SHIP
    ) {

        return "ready_to_ship";

    }


    /*
     * Setelah 70 menit
     */

    return "completed";


}

/* =========================================
GET STATUS LABEL
========================================= */

function getDikaOrderStatusLabel(status) {

    const labels = {

        created:
            "Pesanan Dibuat",

        pending:
            "Menunggu Konfirmasi",

        confirmed:
            "Pesanan Dikonfirmasi",

        preparing:
            "Sedang Disiapkan",

        ready_to_ship:
            "Siap Dikirim",

        completed:
            "Selesai",

        cancelled:
            "Dibatalkan"

    };


    return labels[status] ||
        "Menunggu Konfirmasi";


}

/* =========================================
UPDATE AUTOMATIC ORDER STATUS
========================================= */

function updateDikaAutomaticOrderStatuses() {

    const history =
        getDikaOrderHistory();


    let hasChanges =
        false;


    const updatedHistory =
        history.map(order => {

            /*
             * Jangan ubah pesanan
             * yang dibatalkan.
             */

            if (
                order.status === "cancelled"
            ) {

                return order;

            }


            const automaticStatus =
                getDikaAutomaticOrderStatus(
                    order
                );


            /*
             * Status belum berubah.
             */

            if (
                order.status ===
                automaticStatus
            ) {

                return order;

            }


            hasChanges = true;


            return {

                ...order,

                status:
                    automaticStatus,

                statusLabel:
                    getDikaOrderStatusLabel(
                        automaticStatus
                    )

            };

        });


    /*
     * Simpan hanya jika ada perubahan.
     */

    if (hasChanges) {

        saveDikaOrderHistory(
            updatedHistory
        );

    }


    return updatedHistory;


}


/* =========================================
   ORDER ID
========================================= */

function generateDikaOrderId() {

    const now =
        new Date();

    const date =
        now.getFullYear().toString() +
        String(
            now.getMonth() + 1
        ).padStart(2, "0") +
        String(
            now.getDate()
        ).padStart(2, "0");


    const random =
        Math.floor(
            1000 +
            Math.random() * 9000
        );


    return `DS-${date}-${random}`;

}


/* =========================================
   SAVE ORDER
========================================= */

function saveDikaOrderToHistory(cart) {

    if (
        !Array.isArray(cart) ||
        !cart.length
    ) {
        return null;
    }


    const history =
        getDikaOrderHistory();


    const total =
        cart.reduce(
            (sum, item) =>
                sum +
                Number(item.price || 0) *
                Number(item.qty || 0),
            0
        );


    const order = {

        id:
            generateDikaOrderId(),

        createdAt:
            new Date().toISOString(),

        status:
            "created",

        statusLabel:
            "Pesanan Dibuat",

        items:
            cart.map(item => ({

                id:
                    item.id,

                name:
                    item.name,

                variant:
                    item.variant || "",

                qty:
                    Number(item.qty || 1),

                price:
                    Number(item.price || 0),

                image:
                    item.image || ""

            })),

        total:
            total

    };


    history.unshift(order);

    saveDikaOrderHistory(history);


    return order;

}


/* =========================================
   FORMAT DATE
========================================= */

function formatDikaOrderDate(dateString) {

    const date =
        new Date(dateString);


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return "-";

    }


    return new Intl.DateTimeFormat(
        "id-ID",
        {
            day: "2-digit",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }
    ).format(date);

}


/* =========================================
   FORMAT SHORT DATE
========================================= */

function formatDikaOrderShortDate(dateString) {

    const date =
        new Date(dateString);


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return "-";

    }


    return new Intl.DateTimeFormat(
        "id-ID",
        {
            day: "2-digit",
            month: "short",
            year: "numeric"
        }
    ).format(date);

}


/* =========================================
   STATUS
========================================= */

/* =========================================
   STATUS PESANAN
========================================= */

function getDikaOrderStatus(status) {

    const statuses = {

        created: {
            className: "created",
            icon: "fa-cart-shopping",
            label: "Pesanan Dibuat",
            step: 0
        },

        pending: {
            className: "pending",
            icon: "fa-clock",
            label: "Menunggu Konfirmasi",
            step: 1
        },

        confirmed: {
            className: "confirmed",
            icon: "fa-circle-check",
            label: "Pesanan Dikonfirmasi",
            step: 2
        },

        preparing: {
            className: "preparing",
            icon: "fa-box-open",
            label: "Sedang Disiapkan",
            step: 3
        },

        ready_to_ship: {
            className: "ready-to-ship",
            icon: "fa-truck-fast",
            label: "Siap Dikirim",
            step: 4
        },

        completed: {
            className: "completed",
            icon: "fa-check-double",
            label: "Selesai",
            step: 5
        },

        cancelled: {
            className: "cancelled",
            icon: "fa-circle-xmark",
            label: "Dibatalkan",
            step: -1
        }

    };


    return (
        statuses[status] ||
        statuses.created
    );

}


/* =========================================
   ORDER STATUS TIMELINE
========================================= */

function createDikaOrderTimeline(order) {

    const status = getDikaOrderStatus(order.status);

    const steps = [
        {
            label: "Pesanan dibuat",
            icon: "fa-cart-shopping"
        },
        {
            label: "Menunggu konfirmasi",
            icon: "fa-clock"
        },
        {
            label: "Pesanan dikonfirmasi",
            icon: "fa-circle-check"
        },
        {
            label: "Sedang disiapkan",
            icon: "fa-box-open"
        },
        {
            label: "Siap dikirim",
            icon: "fa-truck-fast"
        },
        {
            label: "Selesai",
            icon: "fa-check-double"
        }
    ];

    /*
     * Pesanan dibuat selalu merupakan
     * langkah pertama.
     *
     * pending = langkah 1 aktif
     * confirmed = langkah 2 selesai
     * preparing = langkah 3 selesai
     * ready_to_ship = langkah 4 selesai
     * completed = semua selesai
     */

    const activeStepMap = {

        created:
            0,

        pending:
            1,

        confirmed:
            2,

        preparing:
            3,

        ready_to_ship:
            4,

        completed:
            5


    };

    const activeStep =
        activeStepMap[order.status] ?? 0;

    /*
     * Jika pesanan dibatalkan,
     * tampilkan informasi khusus.
     */

    if (order.status === "cancelled") {

        return `
            <section class="dika-order-timeline-section">

                <div class="dika-order-timeline-heading">

                    <div>
                        <span class="eyebrow">
                            STATUS PESANAN
                        </span>

                        <h3>
                            Perjalanan Pesanan
                        </h3>
                    </div>

                </div>

                <div class="dika-order-cancelled">

                    <div class="dika-order-cancelled-icon">
                        <i class="fa-solid fa-circle-xmark"></i>
                    </div>

                    <div>
                        <strong>
                            Pesanan Dibatalkan
                        </strong>

                        <p>
                            Pesanan ini tidak dilanjutkan.
                        </p>
                    </div>

                </div>

            </section>
        `;
    }

    return `
        <section class="dika-order-timeline-section">

            <div class="dika-order-timeline-heading">

                <div>

                    <span class="eyebrow">
                        STATUS PESANAN
                    </span>

                    <h3>
                        Perjalanan Pesanan
                    </h3>

                </div>

                <span class="
                    dika-order-current-status
                    ${status.className}
                ">
                    <i class="
                        fa-solid
                        ${status.icon}
                    "></i>

                    ${status.label}
                </span>

            </div>


            <div class="dika-order-timeline">

                ${steps.map((item, index) => {

        /*
         * Index timeline dimulai dari 0.
         *
         * Step 0 = Pesanan dibuat
         * Step 1 = Menunggu konfirmasi
         * dan seterusnya.
         */

        const stepNumber = index;

        let state = "upcoming";

        if (stepNumber < activeStep) {
            state = "completed";
        }

        if (stepNumber === activeStep) {
            state = "current";
        }

        return `

                        <div class="
                            dika-order-timeline-item
                            ${state}
                        ">

                            <div class="
                                dika-order-timeline-marker
                            ">

                                <div class="
                                    dika-order-timeline-dot
                                ">

                                    <i class="
                                        fa-solid
                                        ${state === "completed"
                ? "fa-check"
                : item.icon
            }
                                    "></i>

                                </div>

                                ${index < steps.length - 1
                ? `
                                            <span class="
                                                dika-order-timeline-line
                                                ${stepNumber < activeStep
                    ? "active"
                    : ""
                }
                                            "></span>
                                        `
                : ""
            }

                            </div>


                            <div class="
                                dika-order-timeline-content
                            ">

                                <strong>
                                    ${item.label}
                                </strong>

                                <span>
                                    ${state === "completed"
                ? "Sudah selesai"
                : state === "current"
                    ? "Status saat ini"
                    : "Menunggu proses"
            }
                                </span>

                            </div>

                        </div>

                    `;

    }).join("")}

            </div>

        </section>
    `;
}

/* =========================================
   RENDER STATS
========================================= */

function renderDikaOrderStats(history) {

    const totalOrders =
        document.getElementById(
            "historyTotalOrders"
        );


    const totalSpent =
        document.getElementById(
            "historyTotalSpent"
        );


    const lastOrder =
        document.getElementById(
            "historyLastOrder"
        );


    if (totalOrders) {

        totalOrders.textContent =
            history.length;

    }


    const spent =
        history.reduce(
            (sum, order) =>
                sum +
                Number(order.total || 0),
            0
        );


    if (totalSpent) {

        totalSpent.textContent =
            rupiah(spent);

    }


    if (lastOrder) {

        if (history.length) {

            lastOrder.textContent =
                formatDikaOrderShortDate(
                    history[0].createdAt
                );

        } else {

            lastOrder.textContent =
                "Belum ada";

        }

    }

}


/* =========================================
   PRODUCT SUMMARY
========================================= */

function getDikaOrderProductSummary(order) {

    if (
        !order.items ||
        !order.items.length
    ) {

        return "Tidak ada produk";

    }


    const names =
        order.items.map(
            item =>
                `${item.name} × ${item.qty}`
        );


    return names.join(", ");

}


/* =========================================
   PESAN LAGI
========================================= */

/*
 * Mengambil isi sebuah pesanan dari riwayat
 * lalu memasukkannya kembali ke keranjang.
 *
 * Produk akan dicocokkan berdasarkan ID.
 *
 * Jika produk masih tersedia:
 * - jumlah ditambahkan
 * - varian tetap dipertahankan
 *
 * Jika produk sudah tidak tersedia:
 * - produk dilewati
 */

function reorderDikaOrder(orderId) {

    const history =
        getDikaOrderHistory();


    const order =
        history.find(
            item =>
                item.id === orderId
        );


    if (
        !order ||
        !Array.isArray(order.items) ||
        !order.items.length
    ) {

        return;

    }


    let cart = [];


    try {

        const savedCart =
            localStorage.getItem(
                "dikaSnackCart"
            );

        const parsedCart =
            JSON.parse(savedCart);


        if (
            Array.isArray(parsedCart)
        ) {

            cart =
                parsedCart;

        }

    } catch {

        cart = [];

    }


    let addedCount = 0;
    let skippedCount = 0;


    order.items.forEach(historyItem => {

        /*
         * Cari produk terbaru berdasarkan ID.
         */
        const product =
            typeof PRODUCTS !== "undefined"
                ? PRODUCTS.find(
                    item =>
                        item.id ===
                        historyItem.id
                )
                : null;


        /*
         * Produk sudah tidak tersedia.
         */
        if (!product) {

            skippedCount++;

            return;

        }


        const variant =
            historyItem.variant ||
            product.variants?.[0] ||
            "";


        const quantity =
            Math.max(
                1,
                Number(
                    historyItem.qty || 1
                )
            );


        /*
         * Cari produk + varian yang sama
         * di keranjang.
         */
        const existing =
            cart.find(
                item =>
                    item.id === product.id &&
                    item.variant === variant
            );


        if (existing) {

            existing.qty =
                Number(
                    existing.qty || 0
                ) + quantity;

        } else {

            cart.push({

                id:
                    product.id,

                name:
                    product.name,

                variant:
                    variant,

                qty:
                    quantity,

                price:
                    Number(
                        product.price || 0
                    ),

                image:
                    product.image || ""

            });

        }


        addedCount += quantity;

    });


    /*
     * Simpan kembali keranjang.
     */
    localStorage.setItem(
        "dikaSnackCart",
        JSON.stringify(cart)
    );


    /*
     * Feedback.
     */
    showDikaReorderFeedback(
        addedCount,
        skippedCount
    );

}


/* =========================================
   REORDER FEEDBACK
========================================= */

function showDikaReorderFeedback(
    addedCount,
    skippedCount
) {

    /*
     * Kalau tidak ada produk yang berhasil
     * dimasukkan ke keranjang.
     */
    if (
        addedCount <= 0
    ) {

        showDikaHistoryToast(
            "Produk dari pesanan ini sudah tidak tersedia.",
            "error"
        );

        return;

    }


    let message =
        `${addedCount} item berhasil dimasukkan ke keranjang.`;

    if (
        skippedCount > 0
    ) {

        message +=
            ` ${skippedCount} produk sudah tidak tersedia.`;

    }


    showDikaHistoryToast(
        message,
        "success"
    );


    /*
     * Beri sedikit waktu agar pengguna
     * melihat feedback sebelum diarahkan.
     */
    setTimeout(() => {

        window.location.href =
            "cart.html";

    }, 700);

}


/* =========================================
   TOAST
========================================= */

function showDikaHistoryToast(
    message,
    type = "success"
) {

    const existing =
        document.getElementById(
            "dikaHistoryToast"
        );


    if (existing) {
        existing.remove();
    }


    const toast =
        document.createElement(
            "div"
        );


    toast.id =
        "dikaHistoryToast";


    toast.className =
        `dika-history-toast ${type}`;


    toast.innerHTML = `

        <div class="dika-history-toast-icon">

            <i class="
                fa-solid
                ${type === "success"
            ? "fa-circle-check"
            : "fa-circle-exclamation"
        }
            "></i>

        </div>

        <div class="dika-history-toast-content">

            <strong>
                ${type === "success"
            ? "Berhasil!"
            : "Tidak dapat memesan ulang"
        }
            </strong>

            <span>
                ${escapeDikaHTML(message)}
            </span>

        </div>

    `;


    document.body.appendChild(
        toast
    );


    requestAnimationFrame(() => {

        toast.classList.add(
            "show"
        );

    });


    setTimeout(() => {

        toast.classList.remove(
            "show"
        );


        setTimeout(() => {

            toast.remove();

        }, 300);

    }, 2200);

}


/* =========================================
   RENDER HISTORY
========================================= */

function renderDikaOrderHistory() {

    const root =
        document.getElementById(
            "historyList"
        );


    if (!root) {
        return;
    }


    const history =
        updateDikaAutomaticOrderStatuses();


    renderDikaOrderStats(
        history
    );


    if (!history.length) {

        root.innerHTML = `

            <div class="history-empty">

                <div class="history-empty-icon">

                    <i class="fa-solid fa-receipt"></i>

                </div>


                <h2>
                    Belum Ada Riwayat Pesanan
                </h2>


                <p>
                    Kamu belum memiliki pesanan yang
                    tersimpan di perangkat ini.
                    Yuk, cari jajanan favoritmu!
                </p>


                <a
                    href="index.html#catalog"
                    class="btn btn-primary"
                >

                    <i class="fa-solid fa-cookie-bite"></i>

                    Lihat Camilan

                </a>

            </div>

        `;

        return;

    }


    root.innerHTML =
        history
            .map(
                order =>
                    createDikaOrderCard(
                        order
                    )
            )
            .join("");


    /*
     * DETAIL
     */

    root
        .querySelectorAll(
            "[data-history-detail]"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    const orderId =
                        button.dataset
                            .historyDetail;


                    openDikaOrderDetail(
                        orderId
                    );

                }
            );

        });


    /*
     * DELETE
     */

    root
        .querySelectorAll(
            "[data-history-delete]"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    const orderId =
                        button.dataset
                            .historyDelete;


                    deleteDikaOrder(
                        orderId
                    );

                }
            );

        });


    /*
     * PESAN LAGI
     */

    root
        .querySelectorAll(
            "[data-history-reorder]"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    const orderId =
                        button.dataset
                            .historyReorder;


                    reorderDikaOrder(
                        orderId
                    );

                }
            );

        });

}


/* =========================================
   CREATE ORDER CARD
========================================= */

function createDikaOrderCard(order) {

    const status =
        getDikaOrderStatus(
            order.status
        );


    const firstItem =
        order.items?.[0];


    const image =
        firstItem?.image ||
        "assets/img/data/dikasnack-basreng.jpeg";


    const productSummary =
        getDikaOrderProductSummary(
            order
        );


    const itemCount =
        (order.items || []).reduce(
            (sum, item) =>
                sum +
                Number(
                    item.qty || 0
                ),
            0
        );


    return `

        <article
            class="history-order-card"
            data-order-id="${escapeDikaHTML(
        order.id
    )}"
        >

            <div class="history-order-main">

                <img
                    class="history-order-image"
                    src="${escapeDikaHTML(
        image
    )}"
                    alt="${escapeDikaHTML(
        firstItem?.name ||
        "Pesanan Dika Snack"
    )}"
                    loading="lazy"
                >


                <div class="history-order-info">

                    <div class="history-order-top">

                        <span class="history-order-id">
                            ${escapeDikaHTML(
        order.id
    )}
                        </span>

                        <span class="history-order-date">
                            ${formatDikaOrderDate(
        order.createdAt
    )}
                        </span>

                    </div>


                    <div class="history-order-products">

                        ${escapeDikaHTML(
        productSummary
    )}

                    </div>

                </div>


                <div class="history-order-total">

                    <span>
                        Total
                    </span>

                    <strong>
                        ${rupiah(
        Number(
            order.total || 0
        )
    )}
                    </strong>

                </div>

            </div>


            <div class="history-order-footer">

                <div class="history-order-footer-left">

                    <span
                        class="
                            history-status
                            ${status.className}
                        "
                    >

                        <i
                            class="
                                fa-solid
                                ${status.icon}
                            "
                        ></i>

                        ${status.label}

                    </span>


                    <span class="history-item-count">

                        ${itemCount}
                        item

                    </span>

                </div>


                <div class="history-order-actions">


                    <!-- PESAN LAGI -->

                    <button
                        type="button"
                        class="
                            history-order-action
                            reorder
                        "
                        data-history-reorder="${escapeDikaHTML(
        order.id
    )}"
                    >

                        <i class="fa-solid fa-rotate-right"></i>

                        Pesan Lagi

                    </button>


                    <!-- DETAIL -->

                    <button
                        type="button"
                        class="history-order-action"
                        data-history-detail="${escapeDikaHTML(
        order.id
    )}"
                    >

                        <i class="fa-solid fa-eye"></i>

                        Detail

                    </button>


                    <!-- HAPUS -->

                    <button
                        type="button"
                        class="
                            history-order-action
                            delete
                        "
                        data-history-delete="${escapeDikaHTML(
        order.id
    )}"
                    >

                        <i class="fa-solid fa-trash"></i>

                        Hapus

                    </button>

                </div>

            </div>

        </article>

    `;

}


/* =========================================
   DETAIL MODAL
========================================= */

function openDikaOrderDetail(orderId) {

    const history =
        updateDikaAutomaticOrderStatuses();


    const order =
        history.find(
            item =>
                item.id === orderId
        );


    if (!order) {
        return;
    }


    const modal =
        document.getElementById(
            "historyDetailModal"
        );


    const content =
        document.getElementById(
            "historyModalContent"
        );


    if (
        !modal ||
        !content
    ) {

        return;

    }


    const status =
        getDikaOrderStatus(
            order.status
        );

    const timelineHTML =
        createDikaOrderTimeline(order);

    const itemsHTML =
        (order.items || [])
            .map(item => {

                const subtotal =
                    Number(
                        item.price || 0
                    ) *
                    Number(
                        item.qty || 0
                    );


                return `
                    <div
                        class="history-detail-item"
                    >

                        <img
                            src="${escapeDikaHTML(
                    item.image || ""
                )}"
                            alt="${escapeDikaHTML(
                    item.name
                )}"
                        >


                        <div
                            class="
                                history-detail-item-info
                            "
                        >

                            <h4>
                                ${escapeDikaHTML(
                    item.name
                )}
                            </h4>


                            <p>

                                Varian:
                                ${escapeDikaHTML(
                    item.variant || "-"
                )}

                                ·

                                ${item.qty} ×
                                ${rupiah(
                    item.price
                )}

                            </p>

                        </div>


                        <strong
                            class="
                                history-detail-item-total
                            "
                        >

                            ${rupiah(
                    subtotal
                )}

                        </strong>

                    </div>

                `;

            })
            .join("");


    const totalItems =
        (order.items || []).reduce(
            (sum, item) =>
                sum +
                Number(
                    item.qty || 0
                ),
            0
        );


    content.innerHTML = `

        <div class="history-detail-header">

            <span class="eyebrow">
                DETAIL PESANAN
            </span>


            <h2>
                ${escapeDikaHTML(
        order.id
    )}
            </h2>


            <div class="history-detail-date">

                ${formatDikaOrderDate(
        order.createdAt
    )}

            </div>


            <div class="history-detail-status">

                <span
                    class="
                        history-status
                        ${status.className}
                    "
                >

                    <i
                        class="
                            fa-solid
                            ${status.icon}
                        "
                    ></i>

                    ${status.label}

                </span>

            </div>

        </div>

        ${timelineHTML}

        <div class="history-detail-items">

            ${itemsHTML}

        </div>


        <div class="history-detail-summary">

            <div
                class="
                    history-detail-summary-row
                "
            >

                <span>
                    Jumlah item
                </span>

                <strong>
                    ${totalItems}
                </strong>

            </div>


            <div
                class="
                    history-detail-summary-row
                    total
                "
            >

                <span>
                    Total Pesanan
                </span>

                <strong>

                    ${rupiah(
        Number(
            order.total || 0
        )
    )}

                </strong>

            </div>

        </div>


        <button
            type="button"
            class="
                history-detail-reorder
            "
            data-detail-reorder="${escapeDikaHTML(
        order.id
    )}"
        >

            <i class="fa-solid fa-rotate-right"></i>

            Pesan Lagi

        </button>

    `;


    /*
     * Tombol Pesan Lagi dari modal detail.
     */

    content
        .querySelector(
            "[data-detail-reorder]"
        )
        ?.addEventListener(
            "click",
            () => {

                reorderDikaOrder(
                    order.id
                );

            }
        );


    modal.classList.add(
        "show"
    );


    modal.setAttribute(
        "aria-hidden",
        "false"
    );


    document.body.style.overflow =
        "hidden";

}


/* =========================================
   CLOSE DETAIL
========================================= */

function closeDikaOrderDetail() {

    const modal =
        document.getElementById(
            "historyDetailModal"
        );


    if (!modal) {
        return;
    }


    modal.classList.remove(
        "show"
    );


    modal.setAttribute(
        "aria-hidden",
        "true"
    );


    document.body.style.overflow =
        "";

}


/* =========================================
   DELETE ONE ORDER
========================================= */

function deleteDikaOrder(orderId) {

    const history =
        getDikaOrderHistory();


    const filtered =
        history.filter(
            order =>
                order.id !== orderId
        );


    saveDikaOrderHistory(
        filtered
    );


    renderDikaOrderHistory();

}


/* =========================================
   CLEAR ALL
========================================= */

function openDikaClearHistoryConfirm() {

    const confirm =
        document.getElementById(
            "historyConfirm"
        );


    if (!confirm) {
        return;
    }


    confirm.classList.add(
        "show"
    );


    confirm.setAttribute(
        "aria-hidden",
        "false"
    );

}


function closeDikaClearHistoryConfirm() {

    const confirm =
        document.getElementById(
            "historyConfirm"
        );


    if (!confirm) {
        return;
    }


    confirm.classList.remove(
        "show"
    );


    confirm.setAttribute(
        "aria-hidden",
        "true"
    );

}


function clearDikaOrderHistory() {

    localStorage.removeItem(
        DIKA_ORDER_HISTORY_KEY
    );


    closeDikaClearHistoryConfirm();

    renderDikaOrderHistory();

}


/* =========================================
   ESCAPE HTML
========================================= */

function escapeDikaHTML(value) {

    return String(
        value ?? ""
    )
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );

}


/* =========================================
   INIT
========================================= */

function initDikaOrderHistory() {

    const historyList =
        document.getElementById(
            "historyList"
        );


    if (!historyList) {
        return;
    }


    renderDikaOrderHistory();
    startDikaOrderStatusRefresh();


    /*
     * Close detail
     */

    document
        .getElementById(
            "historyModalClose"
        )
        ?.addEventListener(
            "click",
            closeDikaOrderDetail
        );


    /*
     * Click backdrop
     */

    document
        .getElementById(
            "historyModalBackdrop"
        )
        ?.addEventListener(
            "click",
            closeDikaOrderDetail
        );


    /*
     * Clear all
     */

    document
        .getElementById(
            "historyClearAll"
        )
        ?.addEventListener(
            "click",
            openDikaClearHistoryConfirm
        );


    /*
     * Cancel clear
     */

    document
        .getElementById(
            "historyCancelClear"
        )
        ?.addEventListener(
            "click",
            closeDikaClearHistoryConfirm
        );


    /*
     * Confirm clear
     */

    document
        .getElementById(
            "historyConfirmClear"
        )
        ?.addEventListener(
            "click",
            clearDikaOrderHistory
        );


    /*
     * ESC
     */

    document.addEventListener(
        "keydown",
        event => {

            if (
                event.key !== "Escape"
            ) {
                return;
            }


            const detailModal =
                document.getElementById(
                    "historyDetailModal"
                );


            const clearModal =
                document.getElementById(
                    "historyConfirm"
                );


            if (
                detailModal?.classList.contains(
                    "show"
                )
            ) {

                closeDikaOrderDetail();

            }


            if (
                clearModal?.classList.contains(
                    "show"
                )
            ) {

                closeDikaClearHistoryConfirm();

            }

        }
    );


    /*
     * Current year
     */

    const year =
        document.getElementById(
            "currentYear"
        );


    if (year) {

        year.textContent =
            new Date().getFullYear();

    }

}


document.addEventListener(
    "DOMContentLoaded",
    initDikaOrderHistory
);


/* =========================================
   AUTO REFRESH ORDER STATUS
========================================= */

// setInterval(() => {

//     const historyList =
//         document.getElementById(
//             "historyList"
//         );


//     if (!historyList) {
//         return;
//     }


//     renderDikaOrderHistory();

// }, 5000);

/* =========================================
   LIVE STATUS REFRESH
========================================= */

/* =========================================
LIVE STATUS REFRESH
========================================= */

let dikaOrderStatusRefreshInterval =
null;

function startDikaOrderStatusRefresh() {

/*
 * Hapus interval lama
 * jika sudah ada.
 */

if (
    dikaOrderStatusRefreshInterval
) {

    clearInterval(
        dikaOrderStatusRefreshInterval
    );

}


/*
 * Periksa status setiap 10 detik.
 *
 * 10 detik cukup responsif untuk
 * simulasi frontend dan tetap ringan.
 */

dikaOrderStatusRefreshInterval =
    setInterval(() => {

        const history =
            getDikaOrderHistory();


        const updatedHistory =
            updateDikaAutomaticOrderStatuses();


        /*
         * Render ulang hanya jika
         * terdapat perubahan status.
         */

        if (
            JSON.stringify(history) !==
            JSON.stringify(updatedHistory)
        ) {

            renderDikaOrderHistory();

        }

    }, 10000);

}
