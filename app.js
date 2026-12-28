
/* =================================
   Chicken Game OBS Overlay
   Data Connection
================================= */

const CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbwyChQxzxD4ILADE4c9NuwtXPt8K6WRIxmPOMAt3bb4QTf-u3USlUzzy-pxQi1PD-sd/exec',
  REFRESH_INTERVAL: 2000,
  ASSET_PATH: './assets'
};

let isFetching = false;

// 한글 영웅명 → 실제 이미지 파일명
const HERO_ALIASES = {
  '솔져': 'Soldier_ 76.png',
  '솔저': 'Soldier_ 76.png',
  '벤쳐': 'Venture',
  '벤처': 'Venture',
  '정크랫': 'Junkrat.png',
  '정크렛': 'Junkrat.png'
};

function getCell(data, row, match) {
  return String(data[row - 1]?.[match] ?? '').trim();
}

function splitTeams(value) {
  const parts = value.split(/\s*(?:vs\.?|VS|ｖｓ|:)\s*/i);
  return parts.length >= 2
    ? [parts[0].trim(), parts[1].trim()]
    : ['', ''];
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

function getHeroImage(heroName) {
  const name = heroName.trim();
  if (!name) return '';

  const filename = HERO_ALIASES[name] || name;
  const extension = filename.includes('.') ? '' : '.png';

  return `${CONFIG.ASSET_PATH}/heroes/${encodeURIComponent(filename + extension)}`;
}

function renderHeroes(containerId, value) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.replaceChildren();

  const heroes = value
    .split(/\s*[,/|]\s*/)
    .map(name => name.trim())
    .filter(Boolean);

  heroes.forEach(hero => {
    const img = document.createElement('img');
    img.src = getHeroImage(hero);
    img.alt = hero;
    img.title = hero;
    img.className = 'hero-icon';

    img.onerror = () => {
      const label = document.createElement('span');
      label.textContent = hero;
      label.className = 'hero-fallback';
      img.replaceWith(label);
    };

    container.appendChild(img);
  });
}

function renderBans(value) {
  const container = document.getElementById('current-bans');
  if (!container) return;

  container.replaceChildren();

  const bans = value
    .split('/')
    .map(name => name.trim())
    .filter(Boolean);

  bans.forEach(hero => {
    const img = document.createElement('img');
    img.src = getHeroImage(hero);
    img.alt = hero;
    img.title = hero;
    img.className = 'hero-icon';

    img.onerror = () => {
      const label = document.createElement('span');
      label.textContent = hero;
      label.className = 'hero-fallback';
      img.replaceWith(label);
    };

    container.appendChild(img);
  });
}

function renderData(response) {
  if (!response.success) {
    console.error('API 오류:', response.error);
    return;
  }

  const data = response.data;
  const match = response.currentMatch;
  const set = response.currentSet;

  const matchName = getCell(data, 2, match);
  const score = getCell(data, 3, match);

  const [teamA, teamB] = splitTeams(matchName);
  const [scoreA, scoreB] = score.split(':').map(v => v.trim());

  setText('match-title', `MATCH ${match}`);
  setText('match-name', matchName);

  setText('team-name-a', teamA);
  setText('team-name-b', teamB);

  setImage('team-logo-a', getTeamLogo(teamA));
  setImage('team-logo-b', getTeamLogo(teamB));

  setText('score-a', scoreA ?? '0');
  setText('score-b', scoreB ?? '0');

  setText('current-set', `SET ${set}`);

  // 세트별 데이터 행
  const rows = {
    1: { ban: 4, map: 5, compA: 7, compB: 8 },
    2: { ban: 9, map: 10, compA: 12, compB: 13 },
    3: { ban: 14, map: 15, compA: 17, compB: 18 }
  };

  const selected = rows[set];

  if (selected) {
    setText('map-name', getCell(data, selected.map, match));

    renderBans(getCell(data, selected.ban, match));

    renderHeroes(
      'composition-a',
      getCell(data, selected.compA, match)
    );

    renderHeroes(
      'composition-b',
      getCell(data, selected.compB, match)
    );
  }

  document.body.dataset.match = match;
  document.body.dataset.set = set;
}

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
    renderData(result);

  } catch (error) {
    console.error('데이터 갱신 실패:', error);

  } finally {
    isFetching = false;
  }
}

// 최초 실행 및 주기적 갱신
fetchData();
setInterval(fetchData, CONFIG.REFRESH_INTERVAL);
