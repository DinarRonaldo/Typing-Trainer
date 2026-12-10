const textDisplay = document.getElementById("text-display");
const typingInput = document.getElementById("typing-input");
const languageSelect = document.getElementById("language");

const startButton = document.getElementById("start-button");
const resetButton = document.getElementById("reset-button");

const wpmElement = document.getElementById("wpm");
const accuracyElement = document.getElementById("accuracy");
const timeElement = document.getElementById("time");
const bestElement = document.getElementById("best");
const messageElement = document.getElementById("message");

const TEST_DURATION = 60;
const BEST_SCORE_KEY = "typingTrainerBest";

let texts = {};
let currentText = "";
let timer = null;
let timeLeft = TEST_DURATION;
let isRunning = false;
let isFinished = false;

// Загружаем тексты из JSON-файла
function loadTexts() {
    return fetch("texts.json")
        .then(response => {
            if (!response.ok) {
                throw new Error("Не удалось загрузить тексты");
            }

            return response.json();
        })
        .then(data => {
            texts = data;
            return data;
        });
}

// Выбираем случайный текст
function getRandomText() {
    const language = languageSelect.value;
    const languageTexts = texts[language];

    const randomIndex = Math.floor(
        Math.random() * languageTexts.length
    );

    return languageTexts[randomIndex];
}

// Отображаем текст на странице
function renderText(typedText = "") {
    textDisplay.innerHTML = "";

    [...currentText].forEach((character, index) => {
        const span = document.createElement("span");

        span.textContent = character;

        if (index < typedText.length) {
            if (typedText[index] === character) {
                span.classList.add("correct");
            } else {
                span.classList.add("incorrect");
            }
        }

        if (index === typedText.length) {
            span.classList.add("current");
        }

        textDisplay.appendChild(span);
    });
}

// Подготавливаем новую тренировку
function prepareTest() {
    clearInterval(timer);

    timeLeft = TEST_DURATION;
    isRunning = false;
    isFinished = false;

    typingInput.value = "";
    typingInput.disabled = true;

    timeElement.textContent = timeLeft;
    wpmElement.textContent = "0";
    accuracyElement.textContent = "100";

    messageElement.textContent = "Нажми «Начать» и приступай к печати";

    currentText = getRandomText();
    renderText();
}

// Запускаем таймер
function startTimer() {
    if (isRunning || isFinished) {
        return;
    }

    isRunning = true;

    timer = setInterval(() => {
        timeLeft--;

        timeElement.textContent = timeLeft;

        updateStatistics();

        if (timeLeft <= 0) {
            finishTest();
        }
    }, 1000);
}

// Считаем скорость и точность
function updateStatistics() {
    const typedText = typingInput.value;

    let correctCharacters = 0;

    [...typedText].forEach((character, index) => {
        if (character === currentText[index]) {
            correctCharacters++;
        }
    });

    const typedCharacters = typedText.length;

    const accuracy = typedCharacters > 0
        ? Math.round((correctCharacters / typedCharacters) * 100)
        : 100;

    const elapsedTime = TEST_DURATION - timeLeft;
    const minutes = elapsedTime / 60;

    const wpm = minutes > 0
        ? Math.round((correctCharacters / 5) / minutes)
        : 0;

    wpmElement.textContent = wpm;
    accuracyElement.textContent = accuracy;

    return { wpm, accuracy };
}

// Завершаем тренировку
function finishTest() {
    clearInterval(timer);

    isRunning = false;
    isFinished = true;

    typingInput.disabled = true;

    const result = updateStatistics();
    const bestScore = Number(localStorage.getItem(BEST_SCORE_KEY)) || 0;

    if (result.wpm > bestScore) {
        localStorage.setItem(BEST_SCORE_KEY, result.wpm);
        bestElement.textContent = result.wpm;
        messageElement.textContent = "Новый рекорд! Отличная работа!";
    } else {
        messageElement.textContent =
            `Тест завершён! Твоя скорость: ${result.wpm} WPM`;
    }
}

// Обрабатываем ввод пользователя
typingInput.addEventListener("input", () => {
    if (isFinished) {
        return;
    }

    if (!isRunning && typingInput.value.length > 0) {
        startTimer();
    }

    renderText(typingInput.value);
    updateStatistics();

    if (typingInput.value.length >= currentText.length) {
        finishTest();
    }
});

// Кнопка начала тренировки
startButton.addEventListener("click", () => {
    if (Object.keys(texts).length === 0) {
        loadTexts()
            .then(() => {
                prepareTest();
                typingInput.disabled = false;
                typingInput.focus();
            })
            .catch(error => {
                messageElement.textContent = error.message;
            });
    } else {
        prepareTest();
        typingInput.disabled = false;
        typingInput.focus();
    }
});

// Кнопка сброса
resetButton.addEventListener("click", () => {
    if (Object.keys(texts).length > 0) {
        prepareTest();
    }
});

// Смена языка
languageSelect.addEventListener("change", () => {
    localStorage.setItem("typingTrainerLanguage", languageSelect.value);

    if (Object.keys(texts).length > 0) {
        prepareTest();
    }
});

// Загружаем сохранённые данные
function loadSavedData() {
    const bestScore = localStorage.getItem(BEST_SCORE_KEY);
    const savedLanguage = localStorage.getItem("typingTrainerLanguage");

    bestElement.textContent = bestScore || "0";

    if (savedLanguage) {
        languageSelect.value = savedLanguage;
    }
}

// Первоначальная загрузка
loadSavedData();

loadTexts()
    .then(() => {
        messageElement.textContent =
            "Тексты загружены. Нажми «Начать»!";
    })
    .catch(error => {
        messageElement.textContent =
            "Ошибка загрузки текстов. Запусти проект через Live Server.";
        console.error(error);
    });
