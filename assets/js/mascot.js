/* =========================================================
   DIKA SNACK
   GLOBAL CHIBI MASCOT — VERSION 4
   10 FEATURES
   ========================================================= */

(function () {
    "use strict";

    const CONFIG = {
        speed: 95,
        edgePadding: 18,
        turnPadding: 28,

        drinkDuration: 1800,
        minDrinkInterval: 8000,
        maxDrinkInterval: 15000,

        actionMinInterval: 6000,
        actionMaxInterval: 12000,

        speechDuration: 3200,
        mobileActionMultiplier: 1.35,

        /* 1 = normal */
        enableProduct: true,
        enableExpressions: true,
        enableRandomActions: true,
        enableSpeech: true,
        enableEyeTracking: true,
        enableClickInteraction: true,
        enableEasterEgg: true,
        enableTimePersonality: true
    };

    let mascot = null;
    let positionX = 8;
    let direction = 1;
    let lastTime = null;
    let animationFrame = null;

    let drinkTimer = null;
    let actionTimer = null;
    let speechTimer = null;
    let happyTimer = null;
    let expressionTimer = null;
    let interactionCount = 0;
    let clickCooldown = false;

    let isDrinking = false;
    let isBusy = false;
    let currentWidth = 92;
    let lastMouseX = null;

    const random = (min, max) => Math.random() * (max - min) + min;
    const pick = array => array[Math.floor(Math.random() * array.length)];

    function createMascot() {

        const existing = document.getElementById("dikaSnackMascot");

        if (existing) {
            mascot = existing;

            if (!mascot.querySelector(".dika-mascot__speech")) {
                addEnhancementElements();
            }

            return mascot;
        }

        mascot = document.createElement("div");
        mascot.id = "dikaSnackMascot";
        mascot.className = "dika-mascot";
        mascot.setAttribute("aria-label", "Dika Snack mascot");

        mascot.innerHTML = `

        <div class="dika-mascot__shadow"></div>

        <div class="dika-mascot__character">

            <div class="dika-mascot__body-group">

                <div class="dika-mascot__head">

                    <div class="dika-mascot__hair"></div>

                    <div class="dika-mascot__eye dika-mascot__eye--left"></div>
                    <div class="dika-mascot__eye dika-mascot__eye--right"></div>

                    <div class="dika-mascot__cheek dika-mascot__cheek--left"></div>
                    <div class="dika-mascot__cheek dika-mascot__cheek--right"></div>

                    <div class="dika-mascot__mouth"></div>

                </div>

                <div class="dika-mascot__arm dika-mascot__arm--left"></div>
                <div class="dika-mascot__arm dika-mascot__arm--right"></div>

                <div class="dika-mascot__body">
                    <div class="dika-mascot__logo">DIKA</div>
                </div>

                <div class="dika-mascot__legs">

                    <div class="dika-mascot__leg dika-mascot__leg--left">
                        <div class="dika-mascot__shoe"></div>
                    </div>

                    <div class="dika-mascot__leg dika-mascot__leg--right">
                        <div class="dika-mascot__shoe"></div>
                    </div>

                </div>

                <div class="dika-mascot__coffee">

                    <div class="dika-mascot__steam"></div>

                    <div class="dika-mascot__cup">
                        <div class="dika-mascot__coffee-liquid"></div>
                        <div class="dika-mascot__cup-logo">DIKA</div>
                    </div>

                    <div class="dika-mascot__cup-handle"></div>

                </div>

                <div class="dika-mascot__snack"></div>

            </div>

        </div>

        <div class="dika-mascot__speech">
            <span class="dika-mascot__speech-text"></span>
        </div>
    `;

        document.body.appendChild(mascot);

        updateDimensions();

        setupInteractions();

        return mascot;
    }

    /* =========================================================
       EXTRA ELEMENTS
       ========================================================= */

    function addEnhancementElements() {

        if (!mascot) return;

        if (!mascot.querySelector(".dika-mascot__speech")) {
            const speech = document.createElement("div");

            speech.className = "dika-mascot__speech";

            speech.innerHTML = `
            <span class="dika-mascot__speech-text"></span>
        `;

            mascot.appendChild(speech);
        }

        if (!mascot.querySelector(".dika-mascot__snack")) {

            const snack = document.createElement("div");

            snack.className = "dika-mascot__snack";

            const group = mascot.querySelector(".dika-mascot__body-group");

            if (group) group.appendChild(snack);
        }
    }

    /* =========================================================
       DIMENSIONS
       ========================================================= */

    function updateDimensions() {

        if (!mascot) return;

        const rect = mascot.getBoundingClientRect();

        currentWidth = rect.width || 92;
    }

    function getMaxX() {

        return Math.max(
            CONFIG.edgePadding,
            window.innerWidth - currentWidth - CONFIG.edgePadding
        );
    }

    /* =========================================================
       POSITION
       ========================================================= */

    function applyPosition() {

        if (!mascot) return;

        // Posisi container tetap normal, tidak pernah dibalik.
        mascot.style.transform =
            `translate3d(${positionX}px, 0, 0)`;

        // Hanya karakter yang dibalik saat berjalan ke kiri/kanan.
        const character =
            mascot.querySelector(".dika-mascot__character");

        if (character) {
            character.style.transform =
                direction === 1
                    ? "scaleX(1)"
                    : "scaleX(-1)";
        }
    }

    /* =========================================================
       WALK
       ========================================================= */

    function animate(timestamp) {

        if (!lastTime) {
            lastTime = timestamp;
        }

        const delta = Math.min(
            timestamp - lastTime,
            40
        );

        lastTime = timestamp;

        if (!isBusy) {

            const distance =
                CONFIG.speed * (delta / 1000);

            positionX += distance * direction;

            const maxX = getMaxX();

            const rightTurnPoint = Math.max(
                CONFIG.edgePadding,
                maxX - CONFIG.turnPadding
            );

            if (
                direction === 1 &&
                positionX >= rightTurnPoint
            ) {

                positionX = rightTurnPoint;
                direction = -1;

                smoothTurn();
            }

            const leftTurnPoint =
                CONFIG.edgePadding +
                CONFIG.turnPadding;

            if (
                direction === -1 &&
                positionX <= leftTurnPoint
            ) {

                positionX = leftTurnPoint;
                direction = 1;

                smoothTurn();
            }
        }

        applyPosition();

        animationFrame =
            requestAnimationFrame(animate);
    }

    function smoothTurn() {

        if (!mascot) return;

        mascot.classList.add("is-turning");

        window.setTimeout(() => {
            mascot?.classList.remove("is-turning");
        }, 180);
    }

    /* =========================================================
       SPEECH SYSTEM
       ========================================================= */

    function speak(message, duration = CONFIG.speechDuration) {

        if (!mascot || !CONFIG.enableSpeech) return;

        const speech =
            mascot.querySelector(".dika-mascot__speech");

        const text =
            mascot.querySelector(".dika-mascot__speech-text");

        if (!speech || !text) return;

        text.textContent = message;

        speech.classList.add("is-visible");

        clearTimeout(speechTimer);

        speechTimer = setTimeout(() => {
            speech.classList.remove("is-visible");
        }, duration);
    }

    function hideSpeech() {

        const speech =
            mascot?.querySelector(".dika-mascot__speech");

        speech?.classList.remove("is-visible");
    }

    /* =========================================================
       EXPRESSIONS
       ========================================================= */

    const expressions = [
        {
            state: "is-happy",
            messages: [
                "Hehe 😄",
                "Senang banget!",
                "Mantap! 😋"
            ]
        },
        {
            state: "is-excited",
            messages: [
                "Wihhh! 🤩",
                "Snack time!",
                "Gas ngemil! 🔥"
            ]
        },
        {
            state: "is-surprised",
            messages: [
                "Eh?! 😳",
                "Waduh!",
                "Lho?!"
            ]
        },
        {
            state: "is-cool",
            messages: [
                "Santai dulu 😎",
                "Tetap chill!",
                "Biar aku yang jaga 😎"
            ]
        },
        {
            state: "is-sleepy",
            messages: [
                "Ngantuk... 😴",
                "Zzz...",
                "Kopi dulu..."
            ]
        }
    ];

    function clearExpressions() {

        if (!mascot) return;

        expressions.forEach(item => {
            mascot.classList.remove(item.state);
        });
    }

    function showExpression(state, duration = 2200) {

        if (!mascot || !CONFIG.enableExpressions) return;

        clearExpressions();

        mascot.classList.add(state);

        clearTimeout(expressionTimer);

        expressionTimer = setTimeout(() => {
            mascot?.classList.remove(state);
        }, duration);
    }

    function randomExpression() {

        if (
            !CONFIG.enableExpressions ||
            isBusy ||
            isDrinking
        ) return;

        const expression = pick(expressions);

        showExpression(expression.state);

        if (Math.random() < .7) {
            speak(pick(expression.messages));
        }
    }

    /* =========================================================
       COFFEE
       ========================================================= */

    function drinkCoffee() {

        if (
            !mascot ||
            isDrinking
        ) return;

        isDrinking = true;
        isBusy = true;

        mascot.classList.remove(
            "is-happy",
            "is-excited",
            "is-surprised",
            "is-cool",
            "is-sleepy"
        );

        mascot.classList.add("is-drinking");

        if (CONFIG.enableSpeech) {
            speak("Ahhh... mantap ☕😌", 2300);
        }

        window.setTimeout(() => {

            if (!mascot) return;

            mascot.classList.remove("is-drinking");

            mascot.classList.add("is-happy");

            happyTimer = setTimeout(() => {
                mascot?.classList.remove("is-happy");
            }, 1000);

            isDrinking = false;
            isBusy = false;

            scheduleNextDrink();

        }, CONFIG.drinkDuration);
    }

    function scheduleNextDrink() {

        clearTimeout(drinkTimer);

        const delay = random(
            CONFIG.minDrinkInterval,
            CONFIG.maxDrinkInterval
        );

        drinkTimer = setTimeout(
            drinkCoffee,
            delay
        );
    }

    /* =========================================================
       PRODUCT SNACK
       ========================================================= */

    function holdSnack() {

        if (!mascot || !CONFIG.enableProduct) return;

        mascot.classList.add("is-holding-snack");

        speak(
            pick([
                "Cobain snack ini! 😋",
                "Basreng dulu, yuk!",
                "Mie Gulung juga enak!",
                "Ngemil nggak pernah salah 🤤"
            ])
        );

        setTimeout(() => {
            mascot?.classList.remove("is-holding-snack");
        }, 4200);
    }

    function eatSnack() {

        if (!mascot || !CONFIG.enableProduct) return;

        isBusy = true;

        mascot.classList.add(
            "is-holding-snack",
            "is-eating"
        );

        showExpression("is-happy", 2500);

        speak("Mmm... enak banget! 🤤", 3000);

        setTimeout(() => {

            mascot?.classList.remove(
                "is-holding-snack",
                "is-eating"
            );

            isBusy = false;

        }, 2800);
    }

    /* =========================================================
       RANDOM ACTIONS
       ========================================================= */

    function performRandomAction() {

        if (
            !mascot ||
            !CONFIG.enableRandomActions ||
            isBusy ||
            isDrinking
        ) {
            scheduleNextAction();
            return;
        }

        const actions = [
            wave,
            jump,
            lookAround,
            holdSnack,
            randomExpression,
            dance,
            timePersonality
        ];

        const action = pick(actions);

        action();

        scheduleNextAction();
    }

    function scheduleNextAction() {

        clearTimeout(actionTimer);

        if (!CONFIG.enableRandomActions) return;

        let delay = random(
            CONFIG.actionMinInterval,
            CONFIG.actionMaxInterval
        );

        if (window.innerWidth <= 600) {
            delay *= CONFIG.mobileActionMultiplier;
        }

        actionTimer = setTimeout(
            performRandomAction,
            delay
        );
    }

    /* =========================================================
       ACTION: WAVE
       ========================================================= */

    function wave() {

        if (!mascot) return;

        isBusy = true;

        mascot.classList.add("is-waving");

        speak(
            pick([
                "Hai! 👋",
                "Halo! 👋",
                "Makasih sudah mampir!",
                "Welcome di Dika Snack!"
            ])
        );

        setTimeout(() => {
            mascot?.classList.remove("is-waving");
            isBusy = false;
        }, 1700);
    }

    /* =========================================================
       ACTION: JUMP
       ========================================================= */

    function jump() {

        if (!mascot) return;

        isBusy = true;

        mascot.classList.add("is-jumping");

        if (Math.random() < .5) {
            speak("Yay! 🎉");
        }

        setTimeout(() => {
            mascot?.classList.remove("is-jumping");
            isBusy = false;
        }, 750);
    }

    /* =========================================================
       ACTION: LOOK AROUND
       ========================================================= */

    function lookAround() {

        if (!mascot) return;

        isBusy = true;

        const state =
            direction === 1
                ? "is-looking-right"
                : "is-looking-left";

        mascot.classList.add(state);

        setTimeout(() => {
            mascot?.classList.remove(
                "is-looking-right",
                "is-looking-left"
            );

            isBusy = false;
        }, 1300);
    }

    /* =========================================================
       ACTION: DANCE
       ========================================================= */

    function dance() {

        if (!mascot) return;

        isBusy = true;

        mascot.classList.add("is-dancing");

        speak(
            pick([
                "Dancing dulu 💃",
                "Asik! 🎶",
                "Mood ngemil! 😆"
            ])
        );

        setTimeout(() => {
            mascot?.classList.remove("is-dancing");
            isBusy = false;
        }, 1900);
    }

    /* =========================================================
       TIME PERSONALITY
       ========================================================= */

    function timePersonality() {

        if (!CONFIG.enableTimePersonality) return;

        const hour = new Date().getHours();

        let messages;

        if (hour >= 5 && hour < 11) {

            messages = [
                "Selamat pagi! ☀️",
                "Sarapan sambil ngemil? 😋",
                "Pagi-pagi tetap semangat!"
            ];

        } else if (hour >= 11 && hour < 15) {

            messages = [
                "Waktunya ngemil! 😋",
                "Siang gini enaknya snack!",
                "Laper nggak?"
            ];

        } else if (hour >= 15 && hour < 19) {

            messages = [
                "Ngemil sore dulu yuk!",
                "Teman sore paling pas: snack 😋",
                "Sore-sore... ngemil!"
            ];

        } else {

            messages = [
                "Malam-malam masih ngemil? 😏",
                "Jangan lupa istirahat 🌙",
                "Snack terakhir hari ini? 😋"
            ];
        }

        speak(pick(messages));
    }

    /* =========================================================
       EYE TRACKING
       ========================================================= */

    function handleMouseMove(event) {

        if (
            !mascot ||
            !CONFIG.enableEyeTracking ||
            window.innerWidth <= 600
        ) return;

        const center =
            positionX + (currentWidth / 2);

        lastMouseX = event.clientX;

        if (event.clientX > center + 30) {

            mascot.classList.add("is-looking-right");
            mascot.classList.remove("is-looking-left");

        } else if (event.clientX < center - 30) {

            mascot.classList.add("is-looking-left");
            mascot.classList.remove("is-looking-right");

        } else {

            mascot.classList.remove(
                "is-looking-right",
                "is-looking-left"
            );
        }
    }

    /* =========================================================
       CLICK INTERACTION
       ========================================================= */

    function handleMascotClick() {

        if (
            !mascot ||
            !CONFIG.enableClickInteraction ||
            clickCooldown
        ) return;

        interactionCount++;

        clickCooldown = true;

        setTimeout(() => {
            clickCooldown = false;
        }, 350);

        if (
            CONFIG.enableEasterEgg &&
            interactionCount % 10 === 0
        ) {

            dance();

            speak(
                "WKWK ketahuan suka pencet-pencet 😂",
                3500
            );

            return;
        }

        const actions = [
            () => {
                showExpression("is-surprised", 1400);
                speak("Eh! 😳");
            },
            () => {
                showExpression("is-happy", 1500);
                speak("Hehe 😆");
            },
            () => {
                jump();
            },
            () => {
                drinkCoffee();
            },
            () => {
                eatSnack();
            }
        ];

        pick(actions)();
    }

    /* =========================================================
       INTERACTIONS SETUP
       ========================================================= */

    function setupInteractions() {

        if (!mascot) return;

        if (CONFIG.enableClickInteraction) {

            mascot.style.pointerEvents = "auto";
            mascot.style.cursor = "pointer";

            mascot.addEventListener(
                "click",
                handleMascotClick
            );
        }

        if (CONFIG.enableEyeTracking) {

            window.addEventListener(
                "mousemove",
                handleMouseMove,
                { passive: true }
            );
        }
    }

    /* =========================================================
       RESIZE
       ========================================================= */

    function handleResize() {

        updateDimensions();

        const maxX = getMaxX();

        if (positionX > maxX) {
            positionX = maxX;
        }

        applyPosition();
    }

    /* =========================================================
       TAB VISIBILITY
       ========================================================= */

    function handleVisibility() {

        lastTime = null;

        if (document.hidden) {

            clearTimeout(actionTimer);
            clearTimeout(drinkTimer);

        } else {

            scheduleNextDrink();
            scheduleNextAction();
        }
    }

    /* =========================================================
       PAGE CONTEXT
       ========================================================= */

    function detectPageContext() {

        const path =
            window.location.pathname.toLowerCase();

        const page =
            document.body?.innerText?.toLowerCase() || "";

        if (
            path.includes("cart") ||
            path.includes("keranjang")
        ) {

            setTimeout(() => {
                speak(
                    "Wah, keranjangnya sudah penuh! 🛒",
                    3500
                );
            }, 1800);

        } else if (
            path.includes("checkout") ||
            page.includes("checkout")
        ) {

            setTimeout(() => {
                speak(
                    "Sebentar lagi jadi! 🚀",
                    3500
                );
            }, 1800);

        } else if (
            path.includes("product") ||
            path.includes("produk")
        ) {

            setTimeout(() => {
                speak(
                    "Yang ini kelihatannya enak! 😋",
                    3500
                );
            }, 1800);

        } else {

            setTimeout(() => {
                timePersonality();
            }, 2500);
        }
    }

    /* =========================================================
       RANDOM IDLE EXPRESSION
       ========================================================= */

    function scheduleExpression() {

        const delay = random(
            12000,
            22000
        );

        setTimeout(() => {

            if (!document.hidden) {
                randomExpression();
            }

            scheduleExpression();

        }, delay);
    }

    /* =========================================================
       DESTROY
       ========================================================= */

    function destroy() {

        if (animationFrame) {
            cancelAnimationFrame(animationFrame);
            animationFrame = null;
        }

        clearTimeout(drinkTimer);
        clearTimeout(actionTimer);
        clearTimeout(speechTimer);
        clearTimeout(happyTimer);
        clearTimeout(expressionTimer);

        window.removeEventListener(
            "resize",
            handleResize
        );

        document.removeEventListener(
            "visibilitychange",
            handleVisibility
        );

        window.removeEventListener(
            "mousemove",
            handleMouseMove
        );

        if (mascot) {
            mascot.remove();
            mascot = null;
        }

        lastTime = null;
        isBusy = false;
        isDrinking = false;
    }

    /* =========================================================
       INITIALIZE
       ========================================================= */

    function init() {

        if (!document.body) return;

        createMascot();

        addEnhancementElements();

        positionX = CONFIG.edgePadding;
        direction = 1;
        lastTime = null;

        applyPosition();

        if (!animationFrame) {
            animationFrame =
                requestAnimationFrame(animate);
        }

        scheduleNextDrink();
        scheduleNextAction();
        scheduleExpression();

        detectPageContext();

        window.addEventListener(
            "resize",
            handleResize,
            { passive: true }
        );

        document.addEventListener(
            "visibilitychange",
            handleVisibility
        );
    }

    /* =========================================================
       PUBLIC API
       ========================================================= */

    window.DikaMascot = {

        init,

        destroy,

        drink: drinkCoffee,

        snack: holdSnack,

        eat: eatSnack,

        jump,

        wave,

        dance,

        speak,

        happy() {
            showExpression("is-happy");
        },

        excited() {
            showExpression("is-excited");
        },

        surprised() {
            showExpression("is-surprised");
        },

        cool() {
            showExpression("is-cool");
        },

        sleepy() {
            showExpression("is-sleepy");
        },

        setPosition(x) {
            positionX = Math.max(
                CONFIG.edgePadding,
                Math.min(
                    x,
                    getMaxX()
                )
            );

            applyPosition();
        },

        setDirection(value) {

            direction =
                value < 0
                    ? -1
                    : 1;

            applyPosition();
        }
    };

    /* =========================================================
       AUTO START
       ========================================================= */

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            init,
            { once: true }
        );

    } else {

        init();
    }

})();