/**
 * common.js — 공통 유틸리티 (점수 저장/로드/랭킹)
 */

const ScoreManager = {
  /**
   * 점수 저장 (Top 5 유지)
   * @param {string} gameKey - 게임 식별자 (예: '2048', 'memory', 'snake')
   * @param {number} score - 점수
   * @param {string} [extra] - 추가 정보 (예: 난이도, 시간)
   */
  save(gameKey, score, extra = '') {
    const key = `arcade_${gameKey}_scores`;
    const scores = JSON.parse(localStorage.getItem(key) || '[]');
    scores.push({
      score,
      extra,
      date: new Date().toLocaleDateString()
    });
    scores.sort((a, b) => {
      // memory 게임은 점수가 낮을수록 좋음 (시도 횟수)
      if (gameKey === 'memory') return a.score - b.score;
      return b.score - a.score;
    });
    localStorage.setItem(key, JSON.stringify(scores.slice(0, 5)));
  },

  /**
   * Top 5 점수 목록 로드
   * @param {string} gameKey
   * @returns {Array}
   */
  getTop5(gameKey) {
    const key = `arcade_${gameKey}_scores`;
    return JSON.parse(localStorage.getItem(key) || '[]');
  },

  /**
   * 최고 점수 로드
   * @param {string} gameKey
   * @returns {number}
   */
  getBest(gameKey) {
    const scores = this.getTop5(gameKey);
    if (scores.length === 0) return 0;
    return scores[0].score;
  },

  /**
   * 최고 점수 저장 (2048처럼 실시간 갱신 필요 시)
   * @param {string} gameKey
   * @param {number} score
   */
  saveBest(gameKey, score) {
    const key = `arcade_${gameKey}_best`;
    const current = parseInt(localStorage.getItem(key) || '0', 10);
    if (score > current) {
      localStorage.setItem(key, score);
    }
  },

  /**
   * 최고 점수 로드 (실시간용)
   * @param {string} gameKey
   * @returns {number}
   */
  loadBest(gameKey) {
    return parseInt(localStorage.getItem(`arcade_${gameKey}_best`) || '0', 10);
  }
};

/**
 * 랭킹 보드 렌더링 (메인 페이지용)
 * @param {string} containerId - 랭킹 리스트 UL 요소 ID
 * @param {string} gameKey
 * @param {string} [unit='점'] - 점수 단위
 */
function renderRanking(containerId, gameKey, unit = '점') {
  const ul = document.getElementById(containerId);
  if (!ul) return;
  const scores = ScoreManager.getTop5(gameKey);
  ul.innerHTML = '';

  if (scores.length === 0) {
    ul.innerHTML = '<li><span class="empty">기록 없음</span></li>';
    return;
  }

  scores.forEach((entry, i) => {
    const li = document.createElement('li');
    li.innerHTML = `
      <span class="rank">#${i + 1}</span>
      <span class="name">${entry.extra || 'Player'}</span>
      <span class="score">${entry.score.toLocaleString()}${unit}</span>
    `;
    ul.appendChild(li);
  });
}
