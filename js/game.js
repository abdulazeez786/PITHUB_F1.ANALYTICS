// ============================================================
// game.js — F1 Lights Out Reaction Game
// Recreates the real F1 start sequence: 5 lights illuminate one
// by one, then go out together at a random delay. Click/tap the
// instant the lights go out — reaction time is measured in ms
// and compared against real F1 driver averages (~200-250ms).
// State machine kept deliberately simple for a smooth, bug-free
// feel: idle -> arming -> lit -> waiting -> gone -> result.
// ============================================================

const GAME_STATES = { IDLE: 'idle', ARMING: 'arming', LIT: 'lit', GONE: 'gone', JUMPED: 'jumped', RESULT: 'result' };
let gameState = GAME_STATES.IDLE;
let gameLightTimer = null;
let gameLightsOutTime = null;
let gameLeaderboard = JSON.parse(localStorage.getItem('pithub-game-scores') || '[]');

function initGame() {
  const startBtn = document.getElementById('gameStartBtn');
  const track = document.getElementById('gameLightTrack');
  if (!startBtn || !track) return;

  buildLights();
  renderLeaderboard();

  startBtn.addEventListener('click', handleGameStartClick);
  track.addEventListener('click', handleGameTrackClick);
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && document.getElementById('game').classList.contains('is-active')) {
      e.preventDefault();
      handleGameTrackClick();
    }
  });
}

function buildLights() {
  const track = document.getElementById('gameLightTrack');
  track.innerHTML = Array(5).fill(0).map((_, i) => `<div class="light-bulb" data-light="${i}"></div>`).join('');
}

function setLightsLit(count) {
  document.querySelectorAll('.light-bulb').forEach((bulb, i) => {
    bulb.classList.toggle('is-lit', i < count);
  });
}

function handleGameStartClick() {
  if (gameState === GAME_STATES.ARMING || gameState === GAME_STATES.LIT) return; // already running
  startSequence();
}

function startSequence() {
  clearTimeout(gameLightTimer);
  gameState = GAME_STATES.ARMING;
  setLightsLit(0);
  updateGameStatus('Get ready…', '');
  document.getElementById('gameStartBtn').textContent = 'Starting…';
  document.getElementById('gameStartBtn').disabled = true;

  let lit = 0;
  const litInterval = setInterval(() => {
    lit++;
    setLightsLit(lit);
    if (lit >= 5) {
      clearInterval(litInterval);
      gameState = GAME_STATES.LIT;
      updateGameStatus('Lights out any moment… wait for it!', 'is-warning');

      // Random delay before lights go out — this is what makes it a real
      // reaction test rather than a fixed-timing memory game.
      const delay = 1000 + Math.random() * 3500;
      gameLightTimer = setTimeout(() => {
        setLightsLit(0);
        gameState = GAME_STATES.GONE;
        gameLightsOutTime = performance.now();
        updateGameStatus('GO!', 'is-go');
      }, delay);
    }
  }, 700);
}

function handleGameTrackClick() {
  if (gameState === GAME_STATES.ARMING || gameState === GAME_STATES.LIT) {
    // Clicked too early — jump start
    clearTimeout(gameLightTimer);
    gameState = GAME_STATES.JUMPED;
    setLightsLit(0);
    updateGameStatus('🚫 Jump Start! Wait for the lights to go out.', 'is-jump');
    resetStartButton();
    return;
  }

  if (gameState === GAME_STATES.GONE) {
    const reactionMs = Math.round(performance.now() - gameLightsOutTime);
    gameState = GAME_STATES.RESULT;
    showGameResult(reactionMs);
    resetStartButton();
  }
}

function resetStartButton() {
  const btn = document.getElementById('gameStartBtn');
  btn.disabled = false;
  btn.textContent = '🔴 Start Lights';
  gameState = GAME_STATES.IDLE;
}

function updateGameStatus(text, cls) {
  const el = document.getElementById('gameStatus');
  el.textContent = text;
  el.className = `game-status ${cls}`;
}

function showGameResult(ms) {
  const rating = gameRatingFor(ms);
  updateGameStatus(`⚡ ${ms}ms — ${rating.label}`, rating.cls);

  const nameInput = document.getElementById('gameNameInput');
  const name = (nameInput.value || 'Anonymous Driver').trim().slice(0, 20);
  gameLeaderboard.push({ name, ms, date: new Date().toISOString() });
  gameLeaderboard.sort((a, b) => a.ms - b.ms);
  gameLeaderboard = gameLeaderboard.slice(0, 10);
  localStorage.setItem('pithub-game-scores', JSON.stringify(gameLeaderboard));
  renderLeaderboard();
}

function gameRatingFor(ms) {
  if (ms < 150) return { label: 'Suspiciously fast — try again!', cls: 'is-jump' };
  if (ms < 200) return { label: 'F1 Elite — faster than most drivers!', cls: 'is-go' };
  if (ms < 250) return { label: 'F1 Grid Average — solid reaction!', cls: 'is-go' };
  if (ms < 350) return { label: 'Decent — room to improve', cls: 'is-warning' };
  return { label: 'Slow off the line — practice more!', cls: '' };
}

function renderLeaderboard() {
  const list = document.getElementById('gameLeaderboard');
  if (!list) return;
  if (!gameLeaderboard.length) {
    list.innerHTML = '<p class="loading-text">No times recorded yet — hit Start Lights!</p>';
    return;
  }
  list.innerHTML = gameLeaderboard.map((entry, i) => `
    <div class="game-leaderboard-row ${i === 0 ? 'is-first' : ''}">
      <span class="game-rank">${i + 1}</span>
      <span class="game-lb-name">${entry.name}</span>
      <span class="game-lb-time">${entry.ms}ms</span>
    </div>`).join('');
}
