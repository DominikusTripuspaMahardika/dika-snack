(() => {
    "use strict";

    /*
     * ============================================================
     * DIKA SNACK — SMART STORE HOURS SYSTEM
     * ============================================================
     *
     * Jadwal:
     *
     * Senin - Jumat : 08.00 - 18.00 WIB
     * Sabtu         : 07.00 - 15.00 WIB
     * Minggu        : LIBUR
     *
     * Timezone:
     * Asia/Jakarta / WIB / UTC+7
     *
     * ============================================================
     */

    const CONFIG = Object.freeze({

        timeZone: "Asia/Jakarta",

        closedPage: "store-closed.html",

        homePage: "index.html",

        checkInterval: 1000,

        schedule: Object.freeze({

            // Minggu
            0: null,

            // Senin
            1: [8, 0, 18, 0],

            // Selasa
            2: [8, 0, 18, 0],

            // Rabu
            3: [8, 0, 18, 0],

            // Kamis
            4: [8, 0, 18, 0],

            // Jumat
            5: [8, 0, 18, 0],

            // Sabtu
            6: [7, 0, 15, 0]
        }),

        dayNames: Object.freeze([
            "Minggu",
            "Senin",
            "Selasa",
            "Rabu",
            "Kamis",
            "Jumat",
            "Sabtu"
        ])

    });

    /* ============================================================
       DATE HELPERS
    ============================================================ */

    const jakartaFormatter =
        new Intl.DateTimeFormat(
            "en-US",
            {
                timeZone: CONFIG.timeZone,
                weekday: "short",
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hourCycle: "h23"
            }
        );

    function getJakartaParts(date = new Date()) {
        const formatter = new Intl.DateTimeFormat(
            "en-US",
            {
                timeZone: CONFIG.timeZone,
                weekday: "short",
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hourCycle: "h23"
            }
        );

        const parts = formatter.formatToParts(date);

        const result = {};

        for (const part of parts) {
            if (part.type !== "literal") {
                result[part.type] = part.value;
            }
        }

        const weekdayMap = {
            Sun: 0,
            Mon: 1,
            Tue: 2,
            Wed: 3,
            Thu: 4,
            Fri: 5,
            Sat: 6
        };

        return {
            year: Number(result.year),
            month: Number(result.month),
            day: Number(result.day),
            hour: Number(result.hour),
            minute: Number(result.minute),
            second: Number(result.second),
            weekday: weekdayMap[result.weekday]
        };
    }

    /*
     * Membuat object Date berdasarkan waktu WIB.
     *
     * Contoh:
     *
     * 2026-09-04 08:00 WIB
     *
     * dikonversi menjadi:
     *
     * 2026-09-04 01:00 UTC
     */

    function createJakartaDate(
        year,
        month,
        day,
        hour = 0,
        minute = 0,
        second = 0
    ) {

        return new Date(
            Date.UTC(
                year,
                month - 1,
                day,
                hour - 7,
                minute,
                second,
                0
            )
        );
    }

    /* ============================================================
       SCHEDULE
    ============================================================ */

    function getScheduleForDay(day) {

        const schedule =
            CONFIG.schedule[day];

        if (!schedule) {
            return null;
        }

        return {
            openHour: schedule[0],
            openMinute: schedule[1],

            closeHour: schedule[2],
            closeMinute: schedule[3]
        };
    }

    /* ============================================================
       DAY UTILITIES
    ============================================================ */

    function getDateOnly(
        year,
        month,
        day
    ) {

        return createJakartaDate(
            year,
            month,
            day,
            0,
            0,
            0
        );
    }

    function addDays(
        date,
        amount
    ) {

        return new Date(
            date.getTime() +
            amount * 86400000
        );
    }

    function getJakartaDayFromDate(
        date
    ) {

        return getJakartaParts(date);
    }

    /* ============================================================
       CURRENT OPEN STATUS
    ============================================================ */

    function isStoreOpen(
        date = new Date()
    ) {

        const now =
            getJakartaParts(date);

        const schedule =
            getScheduleForDay(
                now.weekday
            );

        if (!schedule) {
            return false;
        }

        const currentMinutes =
            now.hour * 60 +
            now.minute;

        const currentSeconds =
            now.second;

        const currentTotalSeconds =
            currentMinutes * 60 +
            currentSeconds;

        const openTotalSeconds =
            (
                schedule.openHour * 60 +
                schedule.openMinute
            ) * 60;

        const closeTotalSeconds =
            (
                schedule.closeHour * 60 +
                schedule.closeMinute
            ) * 60;

        return (
            currentTotalSeconds >=
            openTotalSeconds
        ) &&
            (
                currentTotalSeconds <
                closeTotalSeconds
            );
    }

    /* ============================================================
       NEXT OPENING
    ============================================================ */

    function getNextOpeningDate(
        date = new Date()
    ) {

        const now =
            getJakartaParts(date);

        /*
         * Cari maksimal 7 hari ke depan.
         */

        for (
            let offset = 0;
            offset <= 7;
            offset++
        ) {

            const candidateBase =
                getDateOnly(
                    now.year,
                    now.month,
                    now.day
                );

            const candidateDate =
                addDays(
                    candidateBase,
                    offset
                );

            const candidateParts =
                getJakartaDayFromDate(
                    candidateDate
                );

            const schedule =
                getScheduleForDay(
                    candidateParts.weekday
                );

            if (!schedule) {
                continue;
            }

            const opening =
                createJakartaDate(
                    candidateParts.year,
                    candidateParts.month,
                    candidateParts.day,
                    schedule.openHour,
                    schedule.openMinute
                );

            if (
                opening.getTime() >
                date.getTime()
            ) {
                return opening;
            }
        }

        return null;
    }

    /* ============================================================
       NEXT CLOSING
    ============================================================ */

    function getNextClosingDate(
        date = new Date()
    ) {

        const now =
            getJakartaParts(date);

        const schedule =
            getScheduleForDay(
                now.weekday
            );

        if (!schedule) {
            return null;
        }

        const closing =
            createJakartaDate(
                now.year,
                now.month,
                now.day,
                schedule.closeHour,
                schedule.closeMinute
            );

        if (
            closing.getTime() >
            date.getTime()
        ) {
            return closing;
        }

        return null;
    }

    /* ============================================================
       PREVIOUS CLOSING BOUNDARY
    ============================================================ */

    function findPreviousClosingBoundary(
        date = new Date()
    ) {

        const now =
            getJakartaParts(date);

        /*
         * Cari penutupan terakhir.
         */

        for (
            let offset = 0;
            offset <= 7;
            offset++
        ) {

            const base =
                getDateOnly(
                    now.year,
                    now.month,
                    now.day
                );

            const candidateDate =
                addDays(
                    base,
                    -offset
                );

            const candidateParts =
                getJakartaDayFromDate(
                    candidateDate
                );

            const schedule =
                getScheduleForDay(
                    candidateParts.weekday
                );

            if (!schedule) {
                continue;
            }

            const closing =
                createJakartaDate(
                    candidateParts.year,
                    candidateParts.month,
                    candidateParts.day,
                    schedule.closeHour,
                    schedule.closeMinute
                );

            if (
                closing.getTime() <=
                date.getTime()
            ) {
                return closing;
            }
        }

        return null;
    }

    /* ============================================================
       COUNTDOWN
    ============================================================ */

    function getCountdown(
        targetDate,
        now = new Date()
    ) {

        if (!targetDate) {

            return {
                totalSeconds: 0,
                hours: 0,
                minutes: 0,
                seconds: 0
            };
        }

        const difference =
            Math.max(
                0,
                targetDate.getTime() -
                now.getTime()
            );

        const totalSeconds =
            Math.floor(
                difference / 1000
            );

        const hours =
            Math.floor(
                totalSeconds / 3600
            );

        const minutes =
            Math.floor(
                (totalSeconds % 3600) /
                60
            );

        const seconds =
            totalSeconds % 60;

        return {
            totalSeconds,
            hours,
            minutes,
            seconds
        };
    }

    /* ============================================================
       DATE FORMAT
    ============================================================ */

    function formatDate(
        date
    ) {

        if (!date) {
            return "";
        }

        return new Intl.DateTimeFormat(
            "id-ID",
            {
                timeZone: CONFIG.timeZone,
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            }
        ).format(date);
    }

    function formatClock(
        date
    ) {

        if (!date) {
            return "";
        }

        return new Intl.DateTimeFormat(
            "id-ID",
            {
                timeZone: CONFIG.timeZone,
                hour: "2-digit",
                minute: "2-digit",
                hour12: false
            }
        ).format(date);
    }

    /* ============================================================
       NEXT OPENING LABEL
    ============================================================ */

    /* ============================================================
   SMART NEXT OPENING LABEL
============================================================ */

    function getNextOpeningLabel(
        opening,
        now = new Date()
    ) {
        if (!opening) {
            return "Jadwal buka berikutnya belum tersedia.";
        }

        const openingParts =
            getJakartaParts(opening);

        const nowParts =
            getJakartaParts(now);

        const openingDate =
            createJakartaDate(
                openingParts.year,
                openingParts.month,
                openingParts.day,
                0,
                0,
                0
            );

        const nowDate =
            createJakartaDate(
                nowParts.year,
                nowParts.month,
                nowParts.day,
                0,
                0,
                0
            );

        const dayDifference =
            Math.round(
                (
                    openingDate.getTime() -
                    nowDate.getTime()
                ) / 86400000
            );

        let dayLabel;

        if (dayDifference === 0) {
            dayLabel = "Hari ini";
        } else if (dayDifference === 1) {
            dayLabel = "Besok";
        } else {
            dayLabel =
                CONFIG.dayNames[
                openingParts.weekday
                ];
        }

        const dateLabel =
            new Intl.DateTimeFormat(
                "id-ID",
                {
                    timeZone: CONFIG.timeZone,
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                }
            ).format(opening);

        const timeLabel =
            formatClock(opening);

        return `${dayLabel} · ${dateLabel} · ${timeLabel} WIB`;
    }

    /* ============================================================
       PROGRESS
    ============================================================ */

    function getProgress(
        now = new Date()
    ) {

        const nextOpening =
            getNextOpeningDate(now);

        if (!nextOpening) {
            return {
                progress: 0,
                start: null,
                end: null
            };
        }

        /*
         * Jika toko sedang tutup:
         *
         * mulai progress dari batas waktu
         * penutupan sebelumnya sampai pembukaan
         * berikutnya.
         */

        const previousClosing =
            findPreviousClosingBoundary(now);

        if (
            previousClosing &&
            previousClosing.getTime() <
            nextOpening.getTime()
        ) {

            const total =
                nextOpening.getTime() -
                previousClosing.getTime();

            const elapsed =
                now.getTime() -
                previousClosing.getTime();

            const progress =
                Math.max(
                    0,
                    Math.min(
                        100,
                        (elapsed / total) * 100
                    )
                );

            return {
                progress,
                start:
                    formatClock(
                        previousClosing
                    ),

                end:
                    `${formatClock(
                        nextOpening
                    )} WIB`
            };
        }

        return {
            progress: 0,
            start: "Sekarang",
            end: formatClock(nextOpening)
        };
    }

    /* ============================================================
       STORE STATE
    ============================================================ */

    function getStoreState(
        now = new Date()
    ) {

        const open =
            isStoreOpen(now);

        if (open) {

            const closing =
                getNextClosingDate(now);

            const countdown =
                getCountdown(
                    closing,
                    now
                );

            return {
                isOpen: true,

                statusLabel:
                    "Toko Sedang Buka",

                nextOpening: null,

                nextClosing: closing,

                countdown,

                progress: 100,

                progressStart:
                    "Sekarang",

                progressEnd:
                    "Tutup " +
                    formatClock(closing) +
                    " WIB"
            };
        }

        const nextOpening =
            getNextOpeningDate(now);

        const countdown =
            getCountdown(
                nextOpening,
                now
            );

        const progress =
            getProgress(now);

        const nowParts =
            getJakartaParts(now);

        const schedule =
            getScheduleForDay(
                nowParts.weekday
            );

        let statusLabel =
            "Toko Sedang Tutup";

        /*
         * Jika hari ini toko belum buka,
         * gunakan status "Segera Buka".
         */

        if (schedule) {

            const currentSeconds =
                (
                    nowParts.hour * 60 +
                    nowParts.minute
                ) * 60 +
                nowParts.second;

            const openSeconds =
                (
                    schedule.openHour * 60 +
                    schedule.openMinute
                ) * 60;

            if (
                currentSeconds <
                openSeconds
            ) {
                statusLabel =
                    "Segera Buka";
            }
        }

        return {

            isOpen: false,

            statusLabel,

            nextOpening,

            nextClosing: null,

            countdown,

            progress:
                progress.progress,

            progressStart:
                progress.start,

            progressEnd:
                progress.end,

            nextOpeningLabel:
                getNextOpeningLabel(
                    nextOpening,
                    now
                )
        };
    }

    /* ============================================================
       REDIRECT
    ============================================================ */

    function redirectToClosedPage() {

        const current =
            window.location.pathname;

        const target =
            CONFIG.closedPage;

        if (
            current.endsWith(
                target
            )
        ) {
            return;
        }

        window.location.href =
            target;
    }

    function redirectToHomePage() {

        const current =
            window.location.pathname;

        const target =
            CONFIG.homePage;

        if (
            current.endsWith(
                target
            )
        ) {
            return;
        }

        window.location.href =
            target;
    }

    /* ============================================================
       CURRENT PAGE GUARD
    ============================================================ */

    function guardCurrentPage() {

        const state =
            getStoreState();

        const path =
            window.location.pathname
                .split("/")
                .pop()
                .toLowerCase();

        const isClosedPage =
            path ===
            CONFIG.closedPage
                .split("/")
                .pop()
                .toLowerCase();

        /*
         * Kalau toko tutup:
         *
         * Halaman toko utama →
         * store-closed.html
         */

        if (
            !state.isOpen &&
            !isClosedPage
        ) {
            redirectToClosedPage();
            return state;
        }

        /*
         * Kalau toko sudah buka:
         *
         * store-closed.html →
         * index.html
         *
         * Untuk halaman closed page,
         * transisi visual akan menangani
         * redirect sehingga tidak langsung
         * lompat.
         */

        return state;
    }

    /* ============================================================
       WATCHER
    ============================================================ */

    function startWatcher() {

        const tick = () => {

            const state =
                getStoreState();

            const path =
                window.location.pathname
                    .split("/")
                    .pop()
                    .toLowerCase();

            const closedPageName =
                CONFIG.closedPage
                    .split("/")
                    .pop()
                    .toLowerCase();

            const isClosedPage =
                path === closedPageName;

            /*
             * Di halaman selain closed page,
             * otomatis redirect jika toko tutup.
             */

            if (
                !isClosedPage &&
                !state.isOpen
            ) {
                redirectToClosedPage();
                return;
            }

            /*
             * Di halaman closed page,
             * jangan redirect langsung.
             *
             * Biarkan HTML menjalankan
             * animasi:
             *
             * 03
             * 02
             * 01
             * 00
             * DIKA SNACK SUDAH BUKA!
             */

            if (
                isClosedPage &&
                state.isOpen
            ) {
                return;
            }
        };

        tick();

        setInterval(
            tick,
            CONFIG.checkInterval
        );

        document.addEventListener(
            "visibilitychange",
            () => {

                if (
                    document.visibilityState ===
                    "visible"
                ) {
                    tick();
                }

            }
        );

        window.addEventListener(
            "pageshow",
            tick
        );
    }

    /* ============================================================
       EXPOSE API
    ============================================================ */

    window.DikaStoreHours =
        Object.freeze({

            config: CONFIG,

            getJakartaParts,

            getScheduleForDay,

            isStoreOpen,

            getNextOpeningDate,

            getNextClosingDate,

            getCountdown,

            getStoreState,

            formatClock,

            formatDate,

            requireOpen:
                guardCurrentPage,

            guardCurrentPage,

            redirectToClosedPage,

            redirectToHomePage
        });

    /* ============================================================
       AUTO WATCH
    ============================================================ */

    startWatcher();

})();