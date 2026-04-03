/**
 * game-tetris.js — 테트리스 게임 로직
 */
(() => {
  const COLS = 10;
  const ROWS = 20;
  const BLOCK = 30; // px per cell
  const COLORS = [
    null,
    '#00f0f0', // I - cyan
    '#0000f0', // J - blue
    '#f0a000', // L - orange
    '#f0f000', // O - yellow
    '#00f000', // S - green
    '#a000f0', // T - purple
    '#f00000', // Z - red
  ];

  // 테트로미노 shapes (각 회전 상태)
  const PIECES = [
    null,
    // I
    [
      [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
      [[0,0,1,0],[0,0,1,0],[0,0,1,0],[0,0,1,0]],
      [[0,0,0,0],[0,0,0,0],[1,1,1,1],[0,0,0,0]],
      [[0,1,0,0],[0,1,0,0],[0,1,0,0],[0,1,0,0]],
    ],
    // J
    [
      [[1,0,0],[1,1,1],[0,0,0]],
      [[0,1,1],[0,1,0],[0,1,0]],
      [[0,0,0],[1,1,1],[0,0,1]],
      [[0,1,0],[0,1,0],[1,1,0]],
    ],
    // L
    [
      [[0,0,1],[1,1,1],[0,0,0]],
      [[0,1,0],[0,1,0],[0,1,1]],
      [[0,0,0],[1,1,1],[1,0,0]],
      [[1,1,0],[0,1,0],[0,1,0]],
    ],
    // O
    [
      [[1,1],[1,1]],
      [[1,1],[1,1]],
      [[1,1],[1,1]],
      [[1,1],[1,1]],
    ],
    // S
    [
      [[0,1,1],[1,1,0],[0,0,0]],
      [[0,1,0],[0,1,1],[0,0,1]],
      [[0,0,0],[0,1,1],[1,1,0]],
      [[1,0,0],[1,1,0],[0,1,0]],
    ],
    // T
    [
      [[0,1,0],[1,1,1],[0,0,0]],
      [[0,1,0],[0,1,1],[0,1,0]],
      [[0,0,0],[1,1,1],[0,1,0]],
      [[0,1,0],[1,1,0],[0,1,0]],
    ],
    // Z
    [
      [[1,1,0],[0,1,1],[0,0,0]],
      [[0,0,1],[0,1,1],[0,1,0]],
      [[0,0,0],[1,1,0],[0,1,1]],
      [[0,1,0],[1,1,0],[1,0,0]],
    ],
  ];

  const canvas = document.getElementById('tetris-canvas');
  const ctx = canvas.getContext('2d');
  const nextCanvas = document.getElementById('next-canvas');
  const nextCtx = nextCanvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const linesEl = document.getElementById('lines');
  const levelEl = document.getElementById('level');
  const bestEl = document.getElementById('best');
  const startBtn = document.getElementById('start-btn');
  const retryBtn = document.getElementById('retry-btn');
  const overlay = document.getElementById('game-over-overlay');
  const finalScoreEl = document.getElementById('final-score');

  let board, current, next, score, lines, level, gameOver, dropInterval, lastDrop, animId;

  // 최고 점수 표시
  bestEl.textContent = ScoreManager.loadBest('tetris').toLocaleString();

  function createBoard() {
    return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
  }

  function randomPiece() {
    const id = Math.floor(Math.random() * 7) + 1;
    return { id, rotation: 0, x: Math.floor((COLS - PIECES[id][0][0].length) / 2), y: 0 };
  }

  function getShape(piece) {
    return PIECES[piece.id][piece.rotation];
  }

  function collides(piece, brd) {
    const shape = getShape(piece);
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        const nx = piece.x + c;
        const ny = piece.y + r;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
        if (ny >= 0 && brd[ny][nx]) return true;
      }
    }
    return false;
  }

  function merge(piece, brd) {
    const shape = getShape(piece);
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        brd[piece.y + r][piece.x + c] = piece.id;
      }
    }
  }

  function clearLines() {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every(cell => cell !== 0)) {
        board.splice(r, 1);
        board.unshift(new Array(COLS).fill(0));
        cleared++;
        r++; // re-check same row
      }
    }
    if (cleared > 0) {
      const points = [0, 100, 300, 500, 800];
      score += (points[cleared] || 800) * level;
      lines += cleared;
      level = Math.floor(lines / 10) + 1;
      dropInterval = Math.max(100, 1000 - (level - 1) * 80);
      updateUI();
    }
  }

  function updateUI() {
    scoreEl.textContent = score.toLocaleString();
    linesEl.textContent = lines;
    levelEl.textContent = level;
    ScoreManager.saveBest('tetris', score);
    bestEl.textContent = ScoreManager.loadBest('tetris').toLocaleString();
  }

  function drawBlock(context, x, y, colorIdx, size) {
    const color = COLORS[colorIdx];
    context.fillStyle = color;
    context.fillRect(x * size, y * size, size - 1, size - 1);
    // highlight
    context.fillStyle = 'rgba(255,255,255,0.15)';
    context.fillRect(x * size, y * size, size - 1, 3);
    context.fillRect(x * size, y * size, 3, size - 1);
  }

  function drawBoard() {
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        ctx.strokeRect(c * BLOCK, r * BLOCK, BLOCK, BLOCK);
      }
    }

    // frozen blocks
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (board[r][c]) {
          drawBlock(ctx, c, r, board[r][c], BLOCK);
        }
      }
    }

    // ghost piece
    if (current) {
      const ghost = { ...current };
      while (!collides({ ...ghost, y: ghost.y + 1 }, board)) {
        ghost.y++;
      }
      const shape = getShape(ghost);
      ctx.globalAlpha = 0.2;
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (shape[r][c]) {
            drawBlock(ctx, ghost.x + c, ghost.y + r, ghost.id, BLOCK);
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    // current piece
    if (current) {
      const shape = getShape(current);
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (shape[r][c]) {
            drawBlock(ctx, current.x + c, current.y + r, current.id, BLOCK);
          }
        }
      }
    }
  }

  function drawNext() {
    nextCtx.fillStyle = '#0a0a1a';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    if (!next) return;
    const shape = getShape(next);
    const size = 22;
    const offsetX = (nextCanvas.width - shape[0].length * size) / 2;
    const offsetY = (nextCanvas.height - shape.length * size) / 2;
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c]) {
          nextCtx.fillStyle = COLORS[next.id];
          nextCtx.fillRect(offsetX + c * size, offsetY + r * size, size - 1, size - 1);
        }
      }
    }
  }

  function drop() {
    const moved = { ...current, y: current.y + 1 };
    if (!collides(moved, board)) {
      current.y++;
    } else {
      merge(current, board);
      clearLines();
      current = next;
      next = randomPiece();
      drawNext();
      if (collides(current, board)) {
        endGame();
      }
    }
  }

  function moveLeft() {
    const moved = { ...current, x: current.x - 1 };
    if (!collides(moved, board)) current.x--;
  }

  function moveRight() {
    const moved = { ...current, x: current.x + 1 };
    if (!collides(moved, board)) current.x++;
  }

  function rotate() {
    const newRotation = (current.rotation + 1) % 4;
    const rotated = { ...current, rotation: newRotation };
    if (!collides(rotated, board)) {
      current.rotation = newRotation;
    } else {
      // wall kick: try shifting left/right
      for (const kick of [-1, 1, -2, 2]) {
        const kicked = { ...rotated, x: rotated.x + kick };
        if (!collides(kicked, board)) {
          current.rotation = newRotation;
          current.x += kick;
          return;
        }
      }
    }
  }

  function hardDrop() {
    while (!collides({ ...current, y: current.y + 1 }, board)) {
      current.y++;
      score += 2;
    }
    merge(current, board);
    clearLines();
    current = next;
    next = randomPiece();
    drawNext();
    if (collides(current, board)) {
      endGame();
    }
    updateUI();
  }

  function endGame() {
    gameOver = true;
    cancelAnimationFrame(animId);
    ScoreManager.saveBest('tetris', score);
    ScoreManager.save('tetris', score);
    finalScoreEl.textContent = score.toLocaleString();
    overlay.classList.add('active');
  }

  function gameLoop(time) {
    if (gameOver) return;
    if (time - lastDrop > dropInterval) {
      drop();
      lastDrop = time;
    }
    drawBoard();
    animId = requestAnimationFrame(gameLoop);
  }

  function startGame() {
    board = createBoard();
    score = 0;
    lines = 0;
    level = 1;
    dropInterval = 1000;
    gameOver = false;
    lastDrop = 0;
    overlay.classList.remove('active');
    current = randomPiece();
    next = randomPiece();
    updateUI();
    drawNext();
    startBtn.style.display = 'none';
    animId = requestAnimationFrame(gameLoop);
  }

  // 키보드 조작
  document.addEventListener('keydown', (e) => {
    if (gameOver || !current) return;
    switch (e.key) {
      case 'ArrowLeft':
        e.preventDefault();
        moveLeft();
        break;
      case 'ArrowRight':
        e.preventDefault();
        moveRight();
        break;
      case 'ArrowDown':
        e.preventDefault();
        drop();
        score += 1;
        updateUI();
        break;
      case 'ArrowUp':
        e.preventDefault();
        rotate();
        break;
      case ' ':
        e.preventDefault();
        hardDrop();
        break;
    }
  });

  // 모바일 컨트롤
  document.querySelectorAll('.tetris-ctrl').forEach(btn => {
    btn.addEventListener('click', () => {
      if (gameOver || !current) return;
      const action = btn.dataset.action;
      switch (action) {
        case 'left': moveLeft(); break;
        case 'right': moveRight(); break;
        case 'down': drop(); score += 1; updateUI(); break;
        case 'rotate': rotate(); break;
        case 'drop': hardDrop(); break;
      }
    });
  });

  startBtn.addEventListener('click', startGame);
  retryBtn.addEventListener('click', startGame);

  // 초기 보드 그리기
  board = createBoard();
  drawBoard();
})();
