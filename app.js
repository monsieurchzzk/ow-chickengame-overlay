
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

  // 신규 영웅
  "안란": "Anran.webp",
  "디몬": "Dmon.webp",
  "독트린": "Doctrine.webp",
  "도미나": "Domina.webp",
  "허드슨": "Hudson.webp",

  // 제트팩 캣 별칭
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
  '안란': 'Anran.webp',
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

let isFetching = false;
let lastGoodResponse = null;

const SET_ROWS = {
  1: { ban: 4, map: 5 },
  2: { ban: 9, map: 10 },
  3: { ban: 14, map: 15 }
};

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
  if (element) element.textContent = value ?? '';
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

// 현재 세트의 팀별 밴 표시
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

// 이전 세트의 팀별 누적 밴 표시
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

// 현재 맵 이미지 표시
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

// API 데이터 갱신
async function fetchData() {
  if (isFetching) return;

  isFetching = true;

  try {
    const response = await fetch(CONFIG.API_URL, {
      cache: 'no-store'
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const result = await response.json();

    if (result.success) {
      renderData(result);
    } else {
      console.error('API 오류:', result.error);
    }

  } catch (error) {
    console.error('데이터 갱신 실패:', error);

    // 마지막 정상 데이터 유지
    if (lastGoodResponse) {
      renderData(lastGoodResponse);
    }

  } finally {
    isFetching = false;
  }
}

// 최초 실행 및 2초마다 갱신
// fetchData();
// setInterval(fetchData, CONFIG.REFRESH_INTERVAL);


// 임시 진단 표시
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

debugBox.textContent = 'API 연결 확인 중...';
document.body.appendChild(debugBox);

function updateDebug(message) {
  debugBox.textContent = message;
}

// 진단용 데이터 갱신
async function fetchData() {
  if (isFetching) return;

  isFetching = true;
  updateDebug('API 요청 시작...');

  try {
    const response = await fetch(CONFIG.API_URL, {
      cache: 'no-store'
    });

    updateDebug(
      `HTTP 응답 수신\n상태 코드: ${response.status}\nJSON 변환 중...`
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || 'API 오류');
    }

    updateDebug(
      `API 수신 성공!\n` +
      `MATCH: ${result.currentMatch}\n` +
      `SET: ${result.currentSet}\n` +
      `데이터 행: ${result.data?.length ?? 0}\n` +
      `레이아웃: ${result.layout?.length ?? 0}`
    );

    renderData(result);

  } catch (error) {
    updateDebug(
      `API 연결 실패!\n${error.name}\n${error.message}`
    );

    console.error('데이터 갱신 실패:', error);

    if (lastGoodResponse) {
      renderData(lastGoodResponse);
    }

  } finally {
    isFetching = false;
  }
}

// 최초 실행 및 2초마다 갱신
fetchData();
setInterval(fetchData, CONFIG.REFRESH_INTERVAL);

