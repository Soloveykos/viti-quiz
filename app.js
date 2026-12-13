"use strict";

const STORAGE_KEY = "viti-trainer-progress";
const blocks = [
  {
    id: "l1a-variant-1",
    source: "1. Базовий курс (L-1A) — Варіант 1",
    title: "Базовий курс L-1A",
    subtitle: "Варіант 1 · загальновійськова підготовка",
  },
  {
    id: "l1b-variant-1",
    source: "2. Фаховий курс зв'язку (L-1B) — Варіант 1",
    title: "Фаховий курс L-1B",
    subtitle: "Варіант 1 · зв’язок та ІТ",
  },
  {
    id: "l1a-variant-2",
    source: "3. Базовий курс (L-1A) — Варіант 2",
    title: "Базовий курс L-1A",
    subtitle: "Варіант 2 · загальновійськова підготовка",
  },
  {
    id: "l1b-variant-2",
    source: "4. Фаховий курс зв'язку (L-1B) — Варіант 2",
    title: "Фаховий курс L-1B",
    subtitle: "Варіант 2 · зв’язок та ІТ",
  },
  {
    id: "comprehensive-30",
    source: "5. Комплексна підготовка — 30 тестів",
    title: "Комплексна підготовка",
    subtitle: "30 запитань · тактика, озброєння, РХБ, МГП, зв'язок",
  },
];

const elements = {
  menu: document.querySelector("#menu-screen"),
  quiz: document.querySelector("#quiz-screen"),
  results: document.querySelector("#results-screen"),
  notice: document.querySelector("#storage-notice"),
  blockList: document.querySelector("#block-list"),
  examButton: document.querySelector("#exam-button"),
  mistakesButton: document.querySelector("#mistakes-button"),
  mistakesCount: document.querySelector("#mistakes-count"),
  shuffleAnswers: document.querySelector("#shuffle-answers"),
  shuffleQuestions: document.querySelector("#shuffle-questions"),
  quizTitle: document.querySelector("#quiz-title"),
  exitButton: document.querySelector("#exit-button"),
  progressTrack: document.querySelector("#progress-track"),
  progressFill: document.querySelector("#progress-fill"),
  questionCount: document.querySelector("#question-count"),
  scoreCount: document.querySelector("#score-count"),
  questionText: document.querySelector("#question-text"),
  questionImage: document.querySelector("#question-image"),
  answerList: document.querySelector("#answer-list"),
  answerFeedback: document.querySelector("#answer-feedback"),
  feedbackHeading: document.querySelector("#feedback-heading"),
  feedbackCopy: document.querySelector("#feedback-copy"),
  nextButton: document.querySelector("#next-button"),
  resultGrade: document.querySelector("#result-grade"),
  resultScore: document.querySelector("#result-score"),
  resultContext: document.querySelector("#result-context"),
  retryButton: document.querySelector("#retry-button"),
  resultsMistakesButton: document.querySelector("#results-mistakes-button"),
  resultsMenuButton: document.querySelector("#results-menu-button"),
};

let progress = loadProgress();
let activeRun = null;
let lastRun = null;

function emptyProgress() {
  return { mistakes: [], bestScores: {} };
}

function loadProgress() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === null) return emptyProgress();

    const parsed = JSON.parse(saved);
    if (
      parsed === null ||
      typeof parsed !== "object" ||
      !Array.isArray(parsed.mistakes) ||
      parsed.mistakes.some((id) => !Number.isInteger(id)) ||
      parsed.bestScores === null ||
      typeof parsed.bestScores !== "object" ||
      Array.isArray(parsed.bestScores)
    ) {
      throw new Error("Неправильний формат даних прогресу.");
    }

    return {
      mistakes: [...new Set(parsed.mistakes)],
      bestScores: parsed.bestScores,
    };
  } catch (error) {
    showStorageNotice(`Не вдалося прочитати збережений прогрес: ${error.message}`);
    return emptyProgress();
  }
}

function saveProgress() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    elements.notice.hidden = true;
  } catch (error) {
    showStorageNotice(`Не вдалося зберегти прогрес у цьому браузері: ${error.message}`);
  }
}

function showStorageNotice(message) {
  elements.notice.textContent = message;
  elements.notice.hidden = false;
}

function validateQuestionData() {
  // Merge all question sets
  const allQuestions = [...QUESTIONS_DATA];
  if (typeof QUESTIONS_1_30 !== 'undefined' && Array.isArray(QUESTIONS_1_30)) {
    allQuestions.push(...QUESTIONS_1_30);
  }

  if (allQuestions.length < 80) {
    throw new Error("База запитань має містити щонайменше 80 записів.");
  }

  const ids = new Set();
  for (const question of allQuestions) {
    if (
      !Number.isInteger(question.id) ||
      ids.has(question.id) ||
      typeof question.question !== "string" ||
      !Array.isArray(question.options) ||
      !Number.isInteger(question.correctIndex) ||
      question.correctIndex < 0 ||
      question.correctIndex >= question.options.length ||
      typeof question.explanation !== "string" ||
      (question.image !== undefined && question.image !== null && typeof question.image !== "string")
    ) {
      throw new Error(`Некоректний запис запитання з ID ${question.id}.`);
    }
    ids.add(question.id);
  }

  for (const block of blocks) {
    const count = allQuestions.filter((question) => question.block === block.source).length;
    if (count === 0) {
      throw new Error(`Набір «${block.title}, ${block.subtitle}» не містить запитань.`);
    }
  }

  // Replace global QUESTIONS_DATA with merged data
  window.QUESTIONS_DATA = allQuestions;
}

function shuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }
  return shuffled;
}

function setScreen(screen) {
  elements.menu.hidden = screen !== "menu";
  elements.quiz.hidden = screen !== "quiz";
  elements.results.hidden = screen !== "results";
  window.scrollTo({ top: 0, behavior: "auto" });
}

function renderBlocks() {
  elements.blockList.replaceChildren();

  for (const [index, block] of blocks.entries()) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "block-card";
    card.setAttribute("aria-label", `Почати: ${block.title}, ${block.subtitle}`);

    const top = document.createElement("span");
    top.className = "block-card-top";
    const number = document.createElement("span");
    number.className = "block-number";
    number.textContent = `НАБІР 0${index + 1}`;
    const best = document.createElement("span");
    best.className = "block-best";
    const bestScore = progress.bestScores[block.id];
    best.textContent = Number.isFinite(bestScore) ? `Найкраще: ${bestScore}%` : "Ще не пройдено";
    top.append(number, best);

    const title = document.createElement("span");
    title.className = "block-card-title";
    title.textContent = block.title;
    const subtitle = document.createElement("span");
    subtitle.className = "block-card-subtitle";
    subtitle.textContent = block.subtitle;
    card.append(top, title, subtitle);
    card.addEventListener("click", () => startRun(block.title, block.subtitle, QUESTIONS_DATA.filter((q) => q.block === block.source), block.id));
    elements.blockList.append(card);
  }

  renderMistakesButton();
}

function renderMistakesButton() {
  const count = progress.mistakes.length;
  elements.mistakesButton.disabled = count === 0;
  elements.mistakesCount.textContent = String(count);
  elements.resultsMistakesButton.hidden = count === 0;
}

function startRun(title, subtitle, questions, blockId = null, mode = "training") {
  if (questions.length === 0) {
    showStorageNotice("У цьому режимі поки немає запитань.");
    return;
  }

  const shouldShuffleAnswers = elements.shuffleAnswers.checked;
  const shouldShuffleQuestions = elements.shuffleQuestions.checked;
  const prepared = questions.map((question) => {
    const options = question.options.map((text, index) => ({
      text,
      isCorrect: index === question.correctIndex,
    }));
    return {
      ...question,
      shuffledOptions: shouldShuffleAnswers ? shuffle(options) : options,
    };
  });

  activeRun = {
    title,
    subtitle,
    blockId,
    mode,
    questions: shouldShuffleQuestions ? shuffle(prepared) : prepared,
    index: 0,
    correct: 0,
    answered: false,
  };
  lastRun = { title, subtitle, questions, blockId, mode };
  elements.quizTitle.textContent = subtitle ? `${title} · ${subtitle}` : title;
  setScreen("quiz");
  renderQuestion();
}

function renderQuestion() {
  const question = activeRun.questions[activeRun.index];
  const total = activeRun.questions.length;
  const progressPercent = Math.round(((activeRun.index + 1) / total) * 100);
  elements.progressFill.style.width = `${progressPercent}%`;
  elements.progressTrack.setAttribute("aria-valuenow", String(progressPercent));
  elements.questionCount.textContent = `Питання ${activeRun.index + 1} з ${total}`;
  elements.scoreCount.textContent = `Правильних: ${activeRun.correct}`;
  elements.questionText.textContent = question.question;
  elements.answerList.replaceChildren();
  elements.answerFeedback.hidden = true;
  elements.answerFeedback.classList.remove("is-wrong");
  elements.nextButton.hidden = true;
  activeRun.answered = false;

  renderQuestionImage(question);

  const letters = "АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ";
  question.shuffledOptions.forEach((option, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-option";
    const letter = document.createElement("span");
    letter.className = "answer-letter";
    letter.setAttribute("aria-hidden", "true");
    letter.textContent = `${letters[index]}.`;
    const text = document.createElement("span");
    text.textContent = option.text;
    button.append(letter, text);
    button.addEventListener("click", () => chooseAnswer(button, option, question));
    elements.answerList.append(button);
  });
}

function renderQuestionImage(question) {
  elements.questionImage.replaceChildren();
  elements.questionImage.hidden = !question.image;
  if (!question.image) return;

  const image = document.createElement("img");
  const imageContent = question.image.trim();
  image.alt = `Ілюстрація до запитання: ${question.question}`;
  image.src = imageContent.startsWith("<svg")
    ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(imageContent)}`
    : imageContent;
  elements.questionImage.append(image);
}

function chooseAnswer(selectedButton, selectedOption, question) {
  if (activeRun.answered) return;
  activeRun.answered = true;

  const buttons = [...elements.answerList.querySelectorAll(".answer-option")];
  for (const button of buttons) button.disabled = true;

  if (selectedOption.isCorrect) {
    selectedButton.classList.add("is-correct");
    activeRun.correct += 1;
    progress.mistakes = progress.mistakes.filter((id) => id !== question.id);
    elements.feedbackHeading.textContent = "✅ Вірно!";
    elements.answerFeedback.classList.remove("is-wrong");
  } else {
    selectedButton.classList.add("is-wrong");
    const correctIndex = question.shuffledOptions.findIndex((option) => option.isCorrect);
    buttons[correctIndex].classList.add("is-correct");
    progress.mistakes = [...new Set([...progress.mistakes, question.id])];
    elements.feedbackHeading.textContent = "❌ Не вірно!";
    elements.answerFeedback.classList.add("is-wrong");
  }

  elements.feedbackCopy.textContent = question.explanation;
  elements.answerFeedback.hidden = false;
  elements.nextButton.hidden = false;
  elements.scoreCount.textContent = `Правильних: ${activeRun.correct}`;
  saveProgress();
  renderMistakesButton();
  elements.nextButton.focus();
}

function advanceQuestion() {
  if (!activeRun || !activeRun.answered) return;
  if (activeRun.index + 1 < activeRun.questions.length) {
    activeRun.index += 1;
    renderQuestion();
    elements.questionText.focus?.();
    return;
  }
  finishRun();
}

function finishRun() {
  const total = activeRun.questions.length;
  const percent = Math.round((activeRun.correct / total) * 100);
  const grade =
    percent >= 90 ? "Відмінно" :
    percent >= 75 ? "Добре" :
    percent >= 60 ? "Задовільно" :
    "Потрібна підготовка";

  if (activeRun.blockId) {
    const previousBest = progress.bestScores[activeRun.blockId] || 0;
    progress.bestScores[activeRun.blockId] = Math.max(previousBest, percent);
    saveProgress();
  }

  elements.resultGrade.textContent = grade;
  elements.resultScore.textContent = `${activeRun.correct}/${total} · ${percent}%`;
  elements.resultContext.textContent = `${activeRun.title}${activeRun.subtitle ? ` · ${activeRun.subtitle}` : ""}`;
  renderMistakesButton();
  setScreen("results");
}

function startExam() {
  const questions = shuffle(QUESTIONS_DATA);
  startRun("Іспит", `${questions.length} випадкових запитань`, questions, null, "exam");
}

function startMistakesRun() {
  const mistakeIds = new Set(progress.mistakes);
  const mistakes = QUESTIONS_DATA.filter((question) => mistakeIds.has(question.id));
  startRun("Робота над помилками", `${mistakes.length} запитань`, mistakes, null, "mistakes");
}

function returnToMenu() {
  activeRun = null;
  renderBlocks();
  setScreen("menu");
}

elements.examButton.addEventListener("click", startExam);
elements.mistakesButton.addEventListener("click", startMistakesRun);
elements.exitButton.addEventListener("click", () => {
  if (activeRun && !window.confirm("Вийти до меню? Поточний результат не буде зараховано.")) return;
  returnToMenu();
});
elements.nextButton.addEventListener("click", advanceQuestion);
elements.retryButton.addEventListener("click", () => {
  if (!lastRun) return;
  startRun(lastRun.title, lastRun.subtitle, lastRun.questions, lastRun.blockId, lastRun.mode);
});
elements.resultsMenuButton.addEventListener("click", returnToMenu);
elements.resultsMistakesButton.addEventListener("click", startMistakesRun);
document.addEventListener("keydown", (event) => {
  if (
    elements.quiz.hidden ||
    !activeRun?.answered ||
    (event.key !== "Enter" && event.key !== " ")
  ) return;
  if (event.target instanceof HTMLButtonElement) return;
  event.preventDefault();
  advanceQuestion();
});

try {
  validateQuestionData();
  renderBlocks();
} catch (error) {
  showStorageNotice(`Не вдалося завантажити тренажер: ${error.message}`);
  elements.examButton.disabled = true;
  elements.mistakesButton.disabled = true;
  for (const button of elements.blockList.querySelectorAll("button")) button.disabled = true;
}
