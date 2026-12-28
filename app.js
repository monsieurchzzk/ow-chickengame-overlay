
/* =================================
   Chicken Game OBS Overlay
   Data Rendering
================================= */

const CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbwyChQxzxD4ILADE4c9NuwtXPt8K6WRIxmPOMAt3bb4QTf-u3USlUzzy-pxQi1PD-sd/exec',
  REFRESH_INTERVAL: 2000,
  ASSET_PATH: './assets'
};

// 영웅 한글명 → 실제 파일명
const HERO_FILES = {
  "안란": "Anran.webp",
  "디몬": "Dmon.webp",
  "독트린": "Doctrine.webp",
  "도미나": "Domina.webp",
  "허드슨": "Hudson.webp",

  "제트팩 캣": "Jetpack_Cat.webp",
  "제트팩캣": "Jetpack_Cat.webp",
  "재트팩캣": "Jetpack_Cat.webp",
  "젯트팩캣": "Jetpack_Cat.webp",
  "잿트팩캣": "Jetpack_Cat.webp",
  "캣": "Jetpack_Cat.webp",

  "시온": "Shion.webp",
  "시에라": "Sierra.webp",
  "벤데타": "Vendetta.webp",
  "우양": "Wuyang.webp",

  '아나': 'Ana.png',
  '애쉬': 'Ashe.png',
  '바티스트': 'Baptiste.png',
  '바스티온': 'Bastion.png',
  '브리기테': 'Brigitte.png',
  '캐서디': 'Cassidy.png',
  '디바': 'D.Va.png',
  'D.Va': 'D.Va.png',
  '둠피스트': 'Doomfist.png',
  '에코': 'Echo.png',
  '엠레': 'Emre.webp',
  '프레야': 'Freja.webp',
  '프레이야': 'Freja.webp',
  '겐지': 'Genji.png',
  '한조': 'Hanzo.png',
  '해저드': 'Hazard.webp',
  '일리아리': 'Illari.webp',
  '일리': 'Illari.webp',
  '정커퀸': 'Junker Queen.png',
  '정커 퀸': 'Junker Queen.png',
  '퀸': 'Junker Queen.png',
  '정크랫': 'Junkrat.png',
  '정크렛': 'Junkrat.png',
  '주노': 'Juno.webp',
  '키리코': 'Kiriko.png',
  '라이프위버': 'Lifeweaver.webp',
  '루시우': 'Lúcio.png',
  '마우가': 'Mauga.webp',
  '메이': 'Mei.png',
  '메르시': 'Mercy.png',
  '미즈키': 'Mizuki.webp',
  '모이라': 'Moira.png',
  '오리사': 'Orisa.png',
  '라마트라': 'Ramattra.webp',
  '리퍼': 'Reaper.png',
  '라인하르트': 'Reinhardt.png',
  '라인': 'Reinhardt.png',
  '로드호그': 'Roadhog.png',
  '호그': 'Roadhog.png',
  '시그마': 'Sigma.png',
  '소전': 'Sojourn.png',
  '솔져': 'Soldier_ 76.png',
  '솔저': 'Soldier_ 76.png',
  '솜브라': 'Sombra.png',
  '시메트라': 'Symmetra.png',
  '시메': 'Symmetra.png',
  '토르비욘': 'Torbjörn.png',
  '톨비': 'Torbjörn.png',
  '트레이서': 'Tracer.png',
  '트레': 'Tracer.png',
  '위도우메이커': 'Widowmaker.png',
  '위도우': 'Widowmaker.png',
  '윈스턴': 'Winston.png',
  '레킹볼': 'Wrecking Ball.png',
  '뽈': 'Wrecking Ball.png',
  '볼': 'Wrecking Ball.png',
  '자리야': 'Zarya.png',
  '자랴': 'Zarya.png',
  '벤쳐': 'Venture.webp',
  '벤처': 'Venture.webp'
};

// 맵 한글명 → 실제 이미지 파일명
const MAP_FILES = {
  '그림스뵈튼': '그림스뵈튼.webp',
  '뉴정크시티': '뉴정크시티.webp',
  '뉴퀸스트리트': '뉴퀸스트리트.webp',
  '리장타워': '리장타워.webp',
  '블리자드월드': '블리자드월드.webp',
  '수라바사': '수라바사.webp',
  '왕의길': '왕의길.webp',
  '왕의 길': '왕의길.webp',
  '일리오스': '일리오스.webp',
  '지브롤터': '지브롤터.webp',
  '감시 기지: 지브롤터': '지브롤터.webp',
  '콜로세오': '콜로세오.webp'
};

let lastGoodResponse = null;
let jsonpRequestActive = false;
let jsonpTimeout = null;

const SET_ROWS = {
  1: { ban: 4, map: 5 },
  2: { ban: 9, map: 10 },
  3: { ban: 14, map: 15 }
};

// =================================
// 데이터 처리 함수
// =================================

function getCell(data, row, match) {
  return String(data[row - 1]?.[match] ?? '').trim();
}

function splitTeams(value) {
  const parts = value.split(/\s*(?:vs\.?|VS|ｖｓ)\s*/i);

  if (parts.length >= 2) {
    return [parts[0].trim(), parts[1].trim()];
  }

  return ['', ''];
}

function splitBans(value) {
  return String(value || '')
    .split('/')
    .map(name => name.trim())
    .filter(Boolean);
}

function setText(id, value) {
  const element = document.getElementById(id);

  if (element) {
    element.textContent = value ?? '';
  }
}

function setImage(id, path) {
  const element = document.getElementById(id);

  if (!element) return;

  if (!path) {
    element.removeAttribute('src');
    element.style.display = 'none';
    return;
  }

  element.src = path;
  element.style.display = 'block';

  element.onerror = () => {
    element.removeAttribute('src');
    element.style.display = 'none';
  };
}

function getTeamLogo(teamName) {
  if (!teamName) return '';

  return `${CONFIG.ASSET_PATH}/teams/${encodeURIComponent(teamName)}.png`;
}

function getHeroPath(name) {
  const filename = HERO_FILES[name] || '';

  if (!filename) return '';

  return `${CONFIG.ASSET_PATH}/heroes/${encodeURIComponent(filename)}`;
}

function createHeroIcon(name, className) {
  const path = getHeroPath(name);

  if (!path) {
    const label = document.createElement('span');
    label.textContent = name;
    label.className = 'hero-fallback';
    return label;
  }

  const img = document.createElement('img');

  img.src = path;
  img.alt = name;
  img.title = name;
  img.className = className;

  img.onerror = () => {
    const label = document.createElement('span');
    label.textContent = name;
    label.className = 'hero-fallback';
    img.replaceWith(label);
  };

  return img;
}

// =================================
// 밴 표시
// =================================

function renderCurrentBans(value) {
  const bans = splitBans(value);

  const containerA = document.querySelector(
    '#current-bans-a .ban-heroes'
  );

  const containerB = document.querySelector(
    '#current-bans-b .ban-heroes'
  );

  if (!containerA || !containerB) return;

  containerA.replaceChildren();
  containerB.replaceChildren();

  if (bans[0]) {
    containerA.appendChild(
      createHeroIcon(bans[0], 'ban-hero-icon')
    );
  }

  if (bans[1]) {
    containerB.appendChild(
      createHeroIcon(bans[1], 'ban-hero-icon')
    );
  }
}

function renderPreviousBans(data, match, currentSet) {
  const containerA = document.getElementById('previous-bans-a');
  const containerB = document.getElementById('previous-bans-b');

  if (!containerA || !containerB) return;

  containerA.replaceChildren();
  containerB.replaceChildren();

  for (let set = 1; set < currentSet; set++) {
    const row = SET_ROWS[set];

    if (!row) continue;

    const bans = splitBans(getCell(data, row.ban, match));

    if (bans[0]) {
      containerA.appendChild(
        createHeroIcon(bans[0], 'previous-ban-icon')
      );
    }

    if (bans[1]) {
      containerB.appendChild(
        createHeroIcon(bans[1], 'previous-ban-icon')
      );
    }
  }
}

// =================================
// 맵 표시
// =================================

function renderMap(mapName) {
  const filename = MAP_FILES[mapName];
  const image = document.getElementById('map-image');

  setText('map-name', mapName);

  if (!image || !filename) {
    setImage('map-image', '');
    return;
  }

  setImage(
    'map-image',
    `${CONFIG.ASSET_PATH}/maps/${encodeURIComponent(filename)}`
  );
}

// =================================
// 전체 데이터 렌더링
// =================================

function renderData(response) {
  if (!response || !response.success) {
    console.error('API 오류:', response?.error);
    return;
  }

  const data = response.data;
  const match = Number(response.currentMatch);
  const set = Number(response.currentSet);

  if (!data || !SET_ROWS[set] || ![1, 2, 3].includes(match)) {
    console.error('데이터 형식이 올바르지 않습니다.');
    return;
  }

  lastGoodResponse = response;

  // 경기명 및 팀 정보
  const matchName = getCell(data, 2, match);
  const [teamA, teamB] = splitTeams(matchName);

  setText('match-title', `MATCH ${match}`);
  setText('match-name', matchName);

  setText('team-name-a', teamA);
  setText('team-name-b', teamB);

  setImage('team-logo-a', getTeamLogo(teamA));
  setImage('team-logo-b', getTeamLogo(teamB));

  // 점수
  const score = getCell(data, 3, match);
  const scoreParts = score.split(':').map(v => v.trim());

  setText('score-a', scoreParts[0] || '0');
  setText('score-b', scoreParts[1] || '0');

  // 현재 세트
  setText('current-set', `SET ${set}`);

  const selected = SET_ROWS[set];

  // 현재 세트 밴 및 맵
  const currentBan = getCell(data, selected.ban, match);
  const currentMap = getCell(data, selected.map, match);

  renderCurrentBans(currentBan);
  renderMap(currentMap);

  // 이전 세트 누적 밴
  renderPreviousBans(data, match, set);

  document.body.dataset.match = match;
  document.body.dataset.set = set;
}

// =================================
// 임시 진단 표시
// =================================

const debugBox = document.createElement('div');

debugBox.id = 'api-debug';

debugBox.style.cssText = `
  position: fixed;
  top: 10px;
  left: 10px;
  z-index: 999999;
  padding: 14px 18px;
  background: rgba(0, 0, 0, 0.9);
  color: white;
  font: 18px/1.6 Arial, sans-serif;
  white-space: pre-wrap;
  border: 2px solid #ffcc00;
`;

debugBox.textContent = 'JSONP 연결 준비 중...';

document.body.appendChild(debugBox);

function updateDebug(message) {
  debugBox.textContent = message;
}

// =================================
// JSONP 데이터 통신
// =================================

function fetchData() {
  if (jsonpRequestActive) return;

  jsonpRequestActive = true;

  const callbackName =
    'chickenGameCallback_' + Date.now();

  const script = document.createElement('script');

  let completed = false;

  updateDebug('JSONP 요청 시작...');

  function cleanup() {
    clearTimeout(jsonpTimeout);
    delete window[callbackName];
    script.remove();
    jsonpRequestActive = false;
  }

  window[callbackName] = function(result) {
    if (completed) return;

    completed = true;
    cleanup();

    if (!result || !result.success) {
      updateDebug(
        'API 오류!\n' + (result?.error || '잘못된 응답')
      );

      return;
    }

    updateDebug(
      `JSONP 수신 성공!\n` +
      `MATCH: ${result.currentMatch}\n` +
      `SET: ${result.currentSet}\n` +
      `데이터 행: ${result.data?.length ?? 0}\n` +
      `레이아웃: ${result.layout?.length ?? 0}`
    );

    renderData(result);
  };

  script.onerror = function() {
    if (completed) return;

    completed = true;
    cleanup();

    updateDebug(
      'JSONP 요청 실패!\n스크립트 로딩 오류'
    );
  };

  jsonpTimeout = setTimeout(() => {
    if (completed) return;

    completed = true;
    cleanup();

    updateDebug(
      'JSONP 요청 실패!\n10초 응답 시간 초과'
    );
  }, 10000);

  const separator = CONFIG.API_URL.includes('?') ? '&' : '?';

  script.src =
    CONFIG.API_URL +
    separator +
    'callback=' + encodeURIComponent(callbackName) +
    '&_=' + Date.now();

  document.head.appendChild(script);
}

// =================================
// 최초 실행 및 자동 갱신
// =================================

fetchData();

setInterval(
  fetchData,
  CONFIG.REFRESH_INTERVAL
);
