/**
 * game-2048.js — 2048 게임 로직
 */
(function () {
  'use strict';

  // ===== State =====
  let grid = [];        // 4x4 2D array
  let score = 0;
  let best = 0;
  let gameOver = false;

  // Track which cells are new or merged for animation
  let newTiles = [];    // [{r, c}]
  let mergedTiles = []; // [{r, c}]

  // ===== DOM References =====
  const gridEl = document.getElementById('grid');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const overlayEl = document.getElementById('game-over-overlay');
  const finalScoreEl = document.getElementById('final-score');
  const newGameBtn = document.getElementById('new-game');
  const retryBtn = document.getElementById('retry-btn');

  // ===== Initialization =====
  function initGame() {
    grid = [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ];
    score = 0;
    gameOver = false;
    newTiles = [];
    mergedTiles = [];

    // Load best score
    best = ScoreManager.loadBest('2048');

    // Hide overlay
    overlayEl.classList.remove('active');

    // Add two starting tiles
    addRandomTile();
    addRandomTile();

    render();
  }

  // ===== Random Tile =====
  function addRandomTile() {
    const emptyCells = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (grid[r][c] === 0) {
          emptyCells.push({ r, c });
        }
      }
    }
    if (emptyCells.length === 0) return;

    const cell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    grid[cell.r][cell.c] = Math.random() < 0.9 ? 2 : 4;
    newTiles.push({ r: cell.r, c: cell.c });
  }

  // ===== Move Logic =====
  /**
   * Process a single line (row or column as array).
   * 1. Compress (remove zeros)
   * 2. Merge adjacent same values
   * 3. Compress again
   * Returns { line, mergedIndices, scoreGain, moved }
   */
  function processLine(line) {
    let scoreGain = 0;
    const mergedIndices = [];

    // Step 1: compress — remove zeros
    let compressed = line.filter(v => v !== 0);

    // Step 2: merge adjacent same values
    for (let i = 0; i < compressed.length - 1; i++) {
      if (compressed[i] === compressed[i + 1]) {
        compressed[i] *= 2;
        scoreGain += compressed[i];
        mergedIndices.push(i);
        compressed[i + 1] = 0;
        i++; // skip next — only merge once
      }
    }

    // Step 3: compress again
    compressed = compressed.filter(v => v !== 0);

    // Pad with zeros
    while (compressed.length < 4) {
      compressed.push(0);
    }

    // Check if moved
    const moved = line.some((v, i) => v !== compressed[i]);

    return { line: compressed, mergedIndices, scoreGain, moved };
  }

  /**
   * Move the board in a direction.
   * @param {'up'|'down'|'left'|'right'} direction
   * @returns {boolean} whether anything moved
   */
  function move(direction) {
    if (gameOver) return false;

    let moved = false;
    let totalScoreGain = 0;
    mergedTiles = [];
    newTiles = [];

    if (direction === 'left') {
      for (let r = 0; r < 4; r++) {
        const row = [grid[r][0], grid[r][1], grid[r][2], grid[r][3]];
        const result = processLine(row);
        if (result.moved) moved = true;
        totalScoreGain += result.scoreGain;
        for (let c = 0; c < 4; c++) {
          grid[r][c] = result.line[c];
        }
        result.mergedIndices.forEach(idx => {
          mergedTiles.push({ r, c: idx });
        });
      }
    } else if (direction === 'right') {
      for (let r = 0; r < 4; r++) {
        const row = [grid[r][3], grid[r][2], grid[r][1], grid[r][0]];
        const result = processLine(row);
        if (result.moved) moved = true;
        totalScoreGain += result.scoreGain;
        const reversed = result.line.slice().reverse();
        for (let c = 0; c < 4; c++) {
          grid[r][c] = reversed[c];
        }
        result.mergedIndices.forEach(idx => {
          mergedTiles.push({ r, c: 3 - idx });
        });
      }
    } else if (direction === 'up') {
      for (let c = 0; c < 4; c++) {
        const col = [grid[0][c], grid[1][c], grid[2][c], grid[3][c]];
        const result = processLine(col);
        if (result.moved) moved = true;
        totalScoreGain += result.scoreGain;
        for (let r = 0; r < 4; r++) {
          grid[r][c] = result.line[r];
        }
        result.mergedIndices.forEach(idx => {
          mergedTiles.push({ r: idx, c });
        });
      }
    } else if (direction === 'down') {
      for (let c = 0; c < 4; c++) {
        const col = [grid[3][c], grid[2][c], grid[1][c], grid[0][c]];
        const result = processLine(col);
        if (result.moved) moved = true;
        totalScoreGain += result.scoreGain;
        const reversed = result.line.slice().reverse();
        for (let r = 0; r < 4; r++) {
          grid[r][c] = reversed[r];
        }
        result.mergedIndices.forEach(idx => {
          mergedTiles.push({ r: 3 - idx, c });
        });
      }
    }

    if (moved) {
      score += totalScoreGain;
      ScoreManager.saveBest('2048', score);
      best = ScoreManager.loadBest('2048');

      addRandomTile();
      render();

      if (isGameOver()) {
        gameOver = true;
        ScoreManager.save('2048', score);
        showGameOver();
      }
    }

    return moved;
  }

  // ===== Game Over Check =====
  function isGameOver() {
    // Check for empty cells
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (grid[r][c] === 0) return false;
      }
    }
    // Check for adjacent same values
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const val = grid[r][c];
        // Check right
        if (c < 3 && grid[r][c + 1] === val) return false;
        // Check down
        if (r < 3 && grid[r + 1][c] === val) return false;
      }
    }
    return true;
  }

  // ===== Render =====
  function render() {
    scoreEl.textContent = score.toLocaleString();
    bestEl.textContent = best.toLocaleString();

    // Clear grid and rebuild 16 children
    gridEl.innerHTML = '';

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const value = grid[r][c];
        const tileDiv = document.createElement('div');

        if (value === 0) {
          tileDiv.className = 'tile tile-empty';
        } else {
          // Determine tile class
          const tileClass = value > 2048 ? 'tile-super' : 'tile-' + value;
          tileDiv.className = 'tile ' + tileClass;
          tileDiv.textContent = value;

          // Font size scaling for large numbers
          if (value >= 1000) {
            tileDiv.style.fontSize = '0.75em';
          }
          if (value >= 10000) {
            tileDiv.style.fontSize = '0.6em';
          }
          if (value >= 100000) {
            tileDiv.style.fontSize = '0.5em';
          }

          // Animation classes
          const isNew = newTiles.some(t => t.r === r && t.c === c);
          const isMerged = mergedTiles.some(t => t.r === r && t.c === c);

          if (isNew) {
            tileDiv.classList.add('tile-new');
          } else if (isMerged) {
            tileDiv.classList.add('tile-merged');
          }
        }

        gridEl.appendChild(tileDiv);
      }
    }
  }

  // ===== Game Over UI =====
  function showGameOver() {
    finalScoreEl.textContent = score.toLocaleString();
    overlayEl.classList.add('active');
  }

  // ===== Keyboard Controls =====
  document.addEventListener('keydown', function (e) {
    const keyMap = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      ArrowRight: 'right'
    };

    const direction = keyMap[e.key];
    if (direction) {
      e.preventDefault();
      move(direction);
    }
  });

  // ===== Mobile Swipe Controls =====
  let touchStartX = 0;
  let touchStartY = 0;

  gridEl.addEventListener('touchstart', function (e) {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  gridEl.addEventListener('touchend', function (e) {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);
    const threshold = 30;

    if (Math.max(absDx, absDy) < threshold) return;

    if (absDx > absDy) {
      move(dx > 0 ? 'right' : 'left');
    } else {
      move(dy > 0 ? 'down' : 'up');
    }
  }, { passive: true });

  // Prevent scrolling on touch over the grid area
  gridEl.addEventListener('touchmove', function (e) {
    e.preventDefault();
  }, { passive: false });

  // ===== Button Events =====
  newGameBtn.addEventListener('click', initGame);
  retryBtn.addEventListener('click', initGame);

  // ===== Start =====
  initGame();
})();
