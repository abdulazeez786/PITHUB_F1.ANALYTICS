// ============================================================
// quiz.js
// FEATURE 04 — Paddock Quiz
// Text/stat-based "guess the driver" game built entirely from
// this season's live standings — no static question bank, so
// the quiz content updates on its own as the grid changes.
// ============================================================

let quizStandings = [];
let quizIndex = 0;
let quizScore = 0;
let quizOrder = [];

function initQuiz() {
  loadQuizData();

  // Single delegated handler for "Next Question" / "Play Again" so
  // listeners never stack up across re-renders.
  document.getElementById('quizNextBtn').addEventListener('click', handleQuizNextClick);
}

function handleQuizNextClick(e) {
  if (e.currentTarget.dataset.mode === 'restart') {
    e.currentTarget.dataset.mode = '';
    quizOrder = shuffle([...quizStandings.keys()]).slice(0, 8);
    quizIndex = 0;
    quizScore = 0;
    renderQuizQuestion();
    return;
  }

  quizIndex += 1;
  if (quizIndex >= quizOrder.length) {
    renderQuizComplete();
  } else {
    renderQuizQuestion();
  }
}


async function loadQuizData() {
  const cluesEl = document.getElementById('quizClues');
  try {
    quizStandings = await PitHubAPI.getDriverStandings();

    if (quizStandings.length < 4) {
      cluesEl.innerHTML = '<p class="loading-text">Not enough live driver data to build a quiz right now.</p>';
      return;
    }

    quizOrder = shuffle([...quizStandings.keys()]).slice(0, 8); // 8 questions
    quizIndex = 0;
    quizScore = 0;
    updateQuizScore();
    renderQuizQuestion();
  } catch (err) {
    cluesEl.innerHTML = '<p class="loading-text">Could not load quiz data. Please refresh.</p>';
    console.error(err);
  }
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function updateQuizScore() {
  document.getElementById('quizScore').textContent = quizScore;
  document.getElementById('quizProgress').textContent =
    `Question ${Math.min(quizIndex + 1, quizOrder.length)} of ${quizOrder.length}`;
}

function renderQuizQuestion() {
  const cluesEl = document.getElementById('quizClues');
  const optionsEl = document.getElementById('quizOptions');
  const feedbackEl = document.getElementById('quizFeedback');
  const nextBtn = document.getElementById('quizNextBtn');

  updateQuizScore();
  feedbackEl.textContent = '';
  nextBtn.style.display = 'none';

  const answerIdx = quizOrder[quizIndex];
  const answer = quizStandings[answerIdx];
  const constructorName = answer.Constructors[0]?.name || 'Unknown team';

  cluesEl.innerHTML = `
    <p>🏎️ Drives for <strong>${constructorName}</strong></p>
    <p>🌍 Nationality: <strong>${answer.Driver.nationality}</strong></p>
    <p>🏆 Currently P${answer.position} with <strong>${answer.points}</strong> points</p>
  `;

  // Build 4 options: the correct driver + 3 random distractors.
  const distractorPool = quizStandings.filter((_, i) => i !== answerIdx);
  const distractors = shuffle(distractorPool).slice(0, 3);
  const options = shuffle([answer, ...distractors]);

  optionsEl.innerHTML = '';
  options.forEach((driver) => {
    const btn = document.createElement('button');
    btn.className = 'quiz-option';
    btn.textContent = `${driver.Driver.givenName} ${driver.Driver.familyName}`;
    const correctName = `${answer.Driver.givenName} ${answer.Driver.familyName}`;
    btn.addEventListener('click', () =>
      handleQuizAnswer(btn, driver.Driver.driverId, answer.Driver.driverId, correctName)
    );
    optionsEl.appendChild(btn);
  });
}

function handleQuizAnswer(button, chosenId, correctId, correctName) {
  const optionButtons = document.querySelectorAll('.quiz-option');
  optionButtons.forEach((b) => (b.disabled = true));

  const feedbackEl = document.getElementById('quizFeedback');
  const nextBtn = document.getElementById('quizNextBtn');

  if (chosenId === correctId) {
    button.classList.add('is-correct');
    feedbackEl.textContent = '✅ Correct!';
    quizScore += 1;
  } else {
    button.classList.add('is-wrong');
    feedbackEl.textContent = '❌ Not quite — the correct answer is highlighted in green.';

    // Reveal the correct answer for learning purposes.
    optionButtons.forEach((b) => {
      if (b.textContent.trim() === correctName) {
        b.classList.add('is-correct');
      }
    });
  }

  updateQuizScore();
  nextBtn.style.display = 'inline-block';
  nextBtn.textContent = quizIndex + 1 >= quizOrder.length ? 'See Final Score →' : 'Next Question →';
}

function renderQuizComplete() {
  const cluesEl = document.getElementById('quizClues');
  const optionsEl = document.getElementById('quizOptions');
  const feedbackEl = document.getElementById('quizFeedback');
  const nextBtn = document.getElementById('quizNextBtn');

  cluesEl.innerHTML = `<p>🏁 Quiz complete! Final score: <strong>${quizScore} / ${quizOrder.length}</strong></p>`;
  optionsEl.innerHTML = '';
  feedbackEl.textContent = '';
  nextBtn.textContent = 'Play Again ↻';
  nextBtn.style.display = 'inline-block';
  nextBtn.dataset.mode = 'restart';
}
