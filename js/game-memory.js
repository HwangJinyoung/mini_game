/**
 * game-memory.js — 메모리 카드 매칭 게임
 */

(function () {
  'use strict';

  // ===== Constants =====
  const EMOJI_POOL = [
    '🍎','🍊','🍋','🍇','🍉','🍓','🫐','🍑','🥝','🍌',
    '🥭','🍍','🥥','🍒','🥑','🌽','🥕','🍄'
  ];

  const difficulties = {
    easy:   { cols: 4, rows: 4, pairs: 8 },
    normal: { cols: 6, rows: 4, pairs: 12 },
    hard:   { cols: 6, rows: 6, pairs: 18 }
  };

  const difficultyLabels = {
    easy: '쉬움',
    normal: '보통',
    hard: '어려움'
  };

  // ===== DOM References =====
  const grid = document.getElementById('memory-grid');
  const attemptsEl = document.getElementById('attempts');
  const timerEl = document.getElementById('timer');
  const completionOverlay = document.getElementById('completion-overlay');
  const completionStats = document.getElementById('completion-stats');
  const replayBtn = document.getElementById('replay-btn');
  const difficultyBtns = document.querySelectorAll('.difficulty-btn');

  // ===== Game State =====
  let currentDifficulty = 'easy';
  let cards = [];
  let flippedCards = [];
  let matchedCount = 0;
  let attempts = 0;
  let timerInterval = null;
  let elapsedSeconds = 0;
  let isLocked = false;

  // ===== Utility: Fisher-Yates Shuffle =====
  function shuffle(array) {
    const arr = array.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // ===== Format Time as MM:SS =====
  function formatTime(seconds) {
    const m = String(Math.floor(seconds / 60)).padStart(2, '0');
    const s = String(seconds % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  // ===== Timer =====
  function startTimer() {
    clearInterval(timerInterval);
    elapsedSeconds = 0;
    timerEl.textContent = '00:00';
    timerInterval = setInterval(function () {
      elapsedSeconds++;
      timerEl.textContent = formatTime(elapsedSeconds);
    }, 1000);
  }

  function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  // ===== Start Game =====
  function startGame(difficulty) {
    currentDifficulty = difficulty;
    const config = difficulties[difficulty];

    // Pick emojis for this difficulty, duplicate for pairs, and shuffle
    const selected = shuffle(EMOJI_POOL).slice(0, config.pairs);
    const paired = shuffle(selected.concat(selected));

    // Build card objects
    cards = paired.map(function (emoji, index) {
      return { id: index, emoji: emoji, flipped: false, matched: false };
    });

    // Reset state
    flippedCards = [];
    matchedCount = 0;
    attempts = 0;
    isLocked = false;
    attemptsEl.textContent = '0';

    // Hide completion overlay
    completionOverlay.classList.remove('active');

    // Set grid columns class
    grid.className = 'memory-grid';
    if (config.cols === 4) {
      grid.classList.add('cols-4');
    } else {
      grid.classList.add('cols-6');
    }

    // Timer
    startTimer();

    // Render
    renderCards();
  }

  // ===== Render Cards =====
  function renderCards() {
    grid.innerHTML = '';

    cards.forEach(function (card, index) {
      var el = document.createElement('div');
      el.className = 'memory-card';
      if (card.flipped) el.classList.add('flipped');
      if (card.matched) el.classList.add('matched');
      el.dataset.index = index;

      // Back face (visible initially)
      var back = document.createElement('div');
      back.className = 'card-face card-back';
      back.textContent = '?';

      // Front face (emoji, revealed when flipped)
      var front = document.createElement('div');
      front.className = 'card-face card-front';
      front.textContent = card.emoji;

      el.appendChild(back);
      el.appendChild(front);

      el.addEventListener('click', function () {
        flipCard(index);
      });

      grid.appendChild(el);
    });
  }

  // ===== Flip Card =====
  function flipCard(index) {
    var card = cards[index];

    // Guard: locked, already flipped, already matched
    if (isLocked || card.flipped || card.matched) return;

    // Flip
    card.flipped = true;
    flippedCards.push(index);

    // Update DOM for this card only (no full re-render)
    var el = grid.children[index];
    el.classList.add('flipped');

    // If two cards are flipped, check match
    if (flippedCards.length === 2) {
      isLocked = true;
      attempts++;
      attemptsEl.textContent = attempts;

      setTimeout(function () {
        checkMatch();
      }, 800);
    }
  }

  // ===== Check Match =====
  function checkMatch() {
    var idx1 = flippedCards[0];
    var idx2 = flippedCards[1];
    var card1 = cards[idx1];
    var card2 = cards[idx2];

    if (card1.emoji === card2.emoji) {
      // Match found
      card1.matched = true;
      card2.matched = true;
      grid.children[idx1].classList.add('matched');
      grid.children[idx2].classList.add('matched');
      matchedCount++;

      // Check game complete
      var totalPairs = difficulties[currentDifficulty].pairs;
      if (matchedCount === totalPairs) {
        gameComplete();
      }
    } else {
      // No match — flip back
      card1.flipped = false;
      card2.flipped = false;
      grid.children[idx1].classList.remove('flipped');
      grid.children[idx2].classList.remove('flipped');
    }

    flippedCards = [];
    isLocked = false;
  }

  // ===== Game Complete =====
  function gameComplete() {
    stopTimer();

    var label = difficultyLabels[currentDifficulty];

    // Save score (attempts = lower is better)
    ScoreManager.save('memory', attempts, label);

    // Show completion overlay
    completionStats.innerHTML =
      '난이도: ' + label + '<br>' +
      '시도: <strong>' + attempts + '회</strong><br>' +
      '시간: <strong>' + formatTime(elapsedSeconds) + '</strong>';
    completionOverlay.classList.add('active');
  }

  // ===== Difficulty Button Handlers =====
  difficultyBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var difficulty = btn.dataset.difficulty;

      // Toggle active class
      difficultyBtns.forEach(function (b) {
        b.classList.remove('active');
      });
      btn.classList.add('active');

      startGame(difficulty);
    });
  });

  // ===== Replay Button =====
  replayBtn.addEventListener('click', function () {
    completionOverlay.classList.remove('active');
    startGame(currentDifficulty);
  });

  // ===== Init: Start with easy difficulty =====
  startGame('easy');

})();
