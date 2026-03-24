/**
 * game-snake.js — Snake 게임 로직
 */
(function () {
  // ===== DOM Elements =====
  const canvas = document.getElementById('snake-canvas');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const startBtn = document.getElementById('start-btn');
  const overlayEl = document.getElementById('game-over-overlay');
  const finalScoreEl = document.getElementById('final-score');
  const retryBtn = document.getElementById('retry-btn');

  // ===== Constants =====
  const GRID_SIZE = 20;
  const CELL_SIZE = canvas.width / GRID_SIZE; // 20 if canvas is 400x400
  const INITIAL_SPEED = 150;
  const SPEED_INCREMENT = 10;
  const MIN_SPEED = 50;

  // ===== Colors =====
  const COLOR_BG = '#1a1a2e';
  const COLOR_GRID = 'rgba(255, 255, 255, 0.03)';
  const COLOR_SNAKE_BODY = '#4ade80';
  const COLOR_SNAKE_HEAD = '#22c55e';
  const COLOR_FOOD = '#e94560';

  // ===== State =====
  let snake = [];
  let direction = { x: 1, y: 0 };
  let nextDirection = { x: 1, y: 0 };
  let food = { x: 0, y: 0 };
  let score = 0;
  let gameRunning = false;
  let gameLoop = null;
  let speed = INITIAL_SPEED;
  let foodEaten = 0;

  // ===== Functions =====

  /**
   * 초기화: 뱀을 중앙에 배치하고 초기 상태 설정 (루프 시작 안 함)
   */
  function init() {
    const centerX = Math.floor(GRID_SIZE / 2);
    const centerY = Math.floor(GRID_SIZE / 2);

    snake = [
      { x: centerX, y: centerY },
      { x: centerX - 1, y: centerY },
      { x: centerX - 2, y: centerY }
    ];

    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;
    speed = INITIAL_SPEED;
    foodEaten = 0;

    scoreEl.textContent = '0';
    placeFood();
    render();
  }

  /**
   * 게임 시작
   */
  function startGame() {
    if (gameRunning) return;

    init();
    gameRunning = true;
    startBtn.style.display = 'none';
    overlayEl.classList.remove('active');
    gameLoop = setInterval(gameStep, speed);
  }

  /**
   * 매 프레임 게임 로직
   */
  function gameStep() {
    // 버퍼된 방향 적용
    direction.x = nextDirection.x;
    direction.y = nextDirection.y;

    // 새 머리 위치 계산
    const head = snake[0];
    const newHead = {
      x: head.x + direction.x,
      y: head.y + direction.y
    };

    // 벽 충돌 체크
    if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
      gameOver();
      return;
    }

    // 자기 몸 충돌 체크
    for (let i = 0; i < snake.length; i++) {
      if (snake[i].x === newHead.x && snake[i].y === newHead.y) {
        gameOver();
        return;
      }
    }

    // 먹이 먹었는지 체크
    if (newHead.x === food.x && newHead.y === food.y) {
      // 꼬리 제거 안 함 (성장)
      score += 10;
      foodEaten++;

      // 속도 증가 (5개마다)
      if (foodEaten % 5 === 0) {
        speed = Math.max(MIN_SPEED, speed - SPEED_INCREMENT);
        clearInterval(gameLoop);
        gameLoop = setInterval(gameStep, speed);
      }

      placeFood();
    } else {
      // 꼬리 제거
      snake.pop();
    }

    // 새 머리 추가
    snake.unshift(newHead);

    render();
  }

  /**
   * 먹이를 뱀 몸 위가 아닌 랜덤 위치에 배치
   */
  function placeFood() {
    let pos;
    let onSnake;

    do {
      pos = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      onSnake = false;
      for (let i = 0; i < snake.length; i++) {
        if (snake[i].x === pos.x && snake[i].y === pos.y) {
          onSnake = true;
          break;
        }
      }
    } while (onSnake);

    food = pos;
  }

  /**
   * 캔버스 렌더링
   */
  function render() {
    const w = canvas.width;
    const h = canvas.height;

    // 배경
    ctx.fillStyle = COLOR_BG;
    ctx.fillRect(0, 0, w, h);

    // 그리드 라인
    ctx.strokeStyle = COLOR_GRID;
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
      // 세로선
      ctx.beginPath();
      ctx.moveTo(i * CELL_SIZE, 0);
      ctx.lineTo(i * CELL_SIZE, h);
      ctx.stroke();
      // 가로선
      ctx.beginPath();
      ctx.moveTo(0, i * CELL_SIZE);
      ctx.lineTo(w, i * CELL_SIZE);
      ctx.stroke();
    }

    // 뱀 몸체
    const gap = 1; // 세그먼트 간격
    for (let i = 0; i < snake.length; i++) {
      const seg = snake[i];
      if (i === 0) {
        // 머리
        ctx.fillStyle = COLOR_SNAKE_HEAD;
      } else {
        ctx.fillStyle = COLOR_SNAKE_BODY;
      }
      ctx.fillRect(
        seg.x * CELL_SIZE + gap,
        seg.y * CELL_SIZE + gap,
        CELL_SIZE - gap * 2,
        CELL_SIZE - gap * 2
      );

      // 머리에 눈 그리기
      if (i === 0) {
        ctx.fillStyle = '#fff';
        const eyeSize = 3;
        const eyeOffset = 5;
        if (direction.x === 1) {
          // 오른쪽
          ctx.fillRect(seg.x * CELL_SIZE + CELL_SIZE - eyeOffset - eyeSize, seg.y * CELL_SIZE + 4, eyeSize, eyeSize);
          ctx.fillRect(seg.x * CELL_SIZE + CELL_SIZE - eyeOffset - eyeSize, seg.y * CELL_SIZE + CELL_SIZE - 4 - eyeSize, eyeSize, eyeSize);
        } else if (direction.x === -1) {
          // 왼쪽
          ctx.fillRect(seg.x * CELL_SIZE + eyeOffset, seg.y * CELL_SIZE + 4, eyeSize, eyeSize);
          ctx.fillRect(seg.x * CELL_SIZE + eyeOffset, seg.y * CELL_SIZE + CELL_SIZE - 4 - eyeSize, eyeSize, eyeSize);
        } else if (direction.y === -1) {
          // 위쪽
          ctx.fillRect(seg.x * CELL_SIZE + 4, seg.y * CELL_SIZE + eyeOffset, eyeSize, eyeSize);
          ctx.fillRect(seg.x * CELL_SIZE + CELL_SIZE - 4 - eyeSize, seg.y * CELL_SIZE + eyeOffset, eyeSize, eyeSize);
        } else {
          // 아래쪽
          ctx.fillRect(seg.x * CELL_SIZE + 4, seg.y * CELL_SIZE + CELL_SIZE - eyeOffset - eyeSize, eyeSize, eyeSize);
          ctx.fillRect(seg.x * CELL_SIZE + CELL_SIZE - 4 - eyeSize, seg.y * CELL_SIZE + CELL_SIZE - eyeOffset - eyeSize, eyeSize, eyeSize);
        }
      }
    }

    // 먹이 (원형)
    ctx.fillStyle = COLOR_FOOD;
    ctx.beginPath();
    ctx.arc(
      food.x * CELL_SIZE + CELL_SIZE / 2,
      food.y * CELL_SIZE + CELL_SIZE / 2,
      CELL_SIZE / 2 - 2,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // 점수 업데이트
    scoreEl.textContent = score.toLocaleString();
  }

  /**
   * 게임 오버
   */
  function gameOver() {
    clearInterval(gameLoop);
    gameLoop = null;
    gameRunning = false;

    // 점수 저장
    ScoreManager.saveBest('snake', score);
    ScoreManager.save('snake', score);

    // 최고 기록 표시 갱신
    const best = ScoreManager.loadBest('snake');
    bestEl.textContent = best.toLocaleString();

    // 오버레이 표시
    finalScoreEl.textContent = score.toLocaleString() + '점';
    overlayEl.classList.add('active');

    // 시작 버튼 다시 표시
    startBtn.style.display = '';
  }

  /**
   * 방향 변경 (180도 반전 방지)
   */
  function changeDirection(newDir) {
    // 현재 진행 방향의 반대로는 변경 불가
    if (direction.x + newDir.x === 0 && direction.y + newDir.y === 0) {
      return;
    }
    nextDirection.x = newDir.x;
    nextDirection.y = newDir.y;
  }

  // ===== Event Listeners =====

  // 키보드 입력
  document.addEventListener('keydown', function (e) {
    const keyMap = {
      ArrowUp:    { x:  0, y: -1 },
      ArrowDown:  { x:  0, y:  1 },
      ArrowLeft:  { x: -1, y:  0 },
      ArrowRight: { x:  1, y:  0 }
    };

    if (keyMap[e.key]) {
      e.preventDefault();
      changeDirection(keyMap[e.key]);
    }
  });

  // 모바일 D-pad 버튼
  document.querySelector('.btn-up').addEventListener('click', function () {
    changeDirection({ x: 0, y: -1 });
  });
  document.querySelector('.btn-down').addEventListener('click', function () {
    changeDirection({ x: 0, y: 1 });
  });
  document.querySelector('.btn-left').addEventListener('click', function () {
    changeDirection({ x: -1, y: 0 });
  });
  document.querySelector('.btn-right').addEventListener('click', function () {
    changeDirection({ x: 1, y: 0 });
  });

  // START 버튼
  startBtn.addEventListener('click', function () {
    startGame();
  });

  // Retry 버튼
  retryBtn.addEventListener('click', function () {
    overlayEl.classList.remove('active');
    startGame();
  });

  // ===== 페이지 로드 시 초기화 =====
  bestEl.textContent = ScoreManager.loadBest('snake').toLocaleString();
  init();
})();
