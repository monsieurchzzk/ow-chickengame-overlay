
const CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbwyChQxzxD4ILADE4c9NuwtXPt8K6WRIxmPOMAt3bb4QTf-u3USlUzzy-pxQi1PD-sd/exec',

  // Apps Script Script Properties에 설정한 LAYOUT_ACCESS_KEY와 동일하게 입력
  ACCESS_KEY: 'ChickenGame_Layout_2026!dlrpakwsk',

  OVERLAY_WIDTH: 1920,
  OVERLAY_HEIGHT: 1080
};

const ELEMENTS = {
  'match-info': '경기 정보',
  'scoreboard': '점수판',
  'set-info': '세트 정보',
  'map-section': '맵 및 밴 영역'
};

const frame = document.getElementById('preview-frame');
const select = document.getElementById('element-select');
const inputX = document.getElementById('position-x');
const inputY = document.getElementById('position-y');
const inputWidth = document.getElementById('element-width');
const inputHeight = document.getElementById('element-height');
const status = document.getElementById('status');

const applyButton = document.getElementById('apply-button');
const saveButton = document.getElementById('save-button');
const resetButton = document.getElementById('reset-button');

let defaultLayouts = {};
let currentLayouts = {};
let selectedElement = null;

// 상태 메시지
function setStatus(message, isError = false) {
  status.textContent = message;
  status.style.color = isError ? '#ff7777' : '#aeb8c8';
}

// iframe 내부 문서
function getOverlayDocument() {
  return frame.contentDocument;
}

// 요소 가져오기
function getElement(id) {
  const doc = getOverlayDocument();
  return doc ? doc.getElementById(id) : null;
}

// 기본 레이아웃 수집
function collectDefaultLayouts() {
  const doc = getOverlayDocument();
  const overlay = doc.getElementById('overlay');
  const overlayRect = overlay.getBoundingClientRect();

  Object.keys(ELEMENTS).forEach(id => {
    const element = getElement(id);
    if (!element) return;

    const rect = element.getBoundingClientRect();

    defaultLayouts[id] = {
      element_id: id,
      x: Math.round(rect.left - overlayRect.left),
      y: Math.round(rect.top - overlayRect.top),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      visible: true
    };
  });

  currentLayouts = JSON.parse(JSON.stringify(defaultLayouts));
}

// 미리보기 크기 조정
function resizePreview() {
  const container = document.querySelector('.preview-container');

  if (!container) return;

  const scale = container.clientWidth / CONFIG.OVERLAY_WIDTH;

  frame.style.transform = `scale(${scale})`;
  frame.style.width = `${CONFIG.OVERLAY_WIDTH}px`;
  frame.style.height = `${CONFIG.OVERLAY_HEIGHT}px`;
}

// 레이아웃 적용
function applyLayout(layout) {
  const element = getElement(layout.element_id);
  if (!element) return;

  element.style.position = 'absolute';
  element.style.left = `${layout.x}px`;
  element.style.top = `${layout.y}px`;
  element.style.width = `${layout.width}px`;
  element.style.height = `${layout.height}px`;
  element.style.transform = 'none';
  element.style.boxSizing = 'border-box';
  element.style.visibility = layout.visible === false ? 'hidden' : 'visible';
}

// 전체 레이아웃 적용
function applyAllLayouts() {
  Object.values(currentLayouts).forEach(applyLayout);
}

// 선택한 요소의 입력창 갱신
function updateInputs() {
  const layout = currentLayouts[selectedElement];

  if (!layout) return;

  inputX.value = layout.x;
  inputY.value = layout.y;
  inputWidth.value = layout.width;
  inputHeight.value = layout.height;
}

// 요소 선택
function selectElement() {
  selectedElement = select.value;

  if (!selectedElement) {
    setStatus('편집할 요소를 선택해 주세요.');
    return;
  }

  updateInputs();
  setStatus(`${ELEMENTS[selectedElement]} 선택됨`);
}

// 입력값 검증
function readInputs() {
  const x = Number(inputX.value);
  const y = Number(inputY.value);
  const width = Number(inputWidth.value);
  const height = Number(inputHeight.value);

  if (![x, y, width, height].every(Number.isFinite)) {
    throw new Error('좌표와 크기를 모두 입력해 주세요.');
  }

  if (
    x < 0 ||
    y < 0 ||
    width <= 0 ||
    height <= 0 ||
    x + width > CONFIG.OVERLAY_WIDTH ||
    y + height > CONFIG.OVERLAY_HEIGHT
  ) {
    throw new Error('화면 범위를 벗어난 값입니다.');
  }

  return {
    element_id: selectedElement,
    x,
    y,
    width,
    height,
    visible: currentLayouts[selectedElement]?.visible !== false
  };
}

// 변경 적용
function applyChanges() {
  try {
    if (!selectedElement) {
      throw new Error('먼저 편집할 요소를 선택해 주세요.');
    }

    const layout = readInputs();

    currentLayouts[selectedElement] = layout;
    applyLayout(layout);

    setStatus('미리보기에 변경 사항을 적용했습니다.');
  } catch (error) {
    setStatus(error.message, true);
  }
}

// 서버에서 저장된 레이아웃 불러오기
async function loadLayouts() {
  try {
    const response = await fetch(CONFIG.API_URL, {
      cache: 'no-store'
    });

    if (!response.ok) {
      throw new Error('API 응답을 받지 못했습니다.');
    }

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || '데이터를 불러오지 못했습니다.');
    }

    if (!Array.isArray(result.layout)) {
      throw new Error('레이아웃 데이터 형식이 올바르지 않습니다.');
    }

    currentLayouts = JSON.parse(JSON.stringify(defaultLayouts));

    result.layout.forEach(saved => {
      if (!ELEMENTS[saved.element_id]) return;

      currentLayouts[saved.element_id] = {
        element_id: saved.element_id,
        x: Number(saved.x),
        y: Number(saved.y),
        width: Number(saved.width),
        height: Number(saved.height),
        visible: saved.visible !== false
      };
    });

    applyAllLayouts();

    setStatus('저장된 레이아웃을 불러왔습니다.');
  } catch (error) {
    setStatus(`레이아웃 불러오기 실패: ${error.message}`, true);
  }
}

// Google Sheets에 저장
async function saveLayouts() {
  try {
    const layouts = Object.values(currentLayouts);

    const response = await fetch(CONFIG.API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify({
        action: 'saveLayout',
        token: CONFIG.ACCESS_KEY,
        layouts
      })
    });

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || '저장에 실패했습니다.');
    }

    setStatus(`레이아웃 저장 완료 (${result.savedCount}개 요소)`);
  } catch (error) {
    setStatus(
      `저장 요청 실패: ${error.message}. 실제 저장 여부는 시트에서 확인해야 합니다.`,
      true
    );
  }
}

// 기본 배치 복원
function resetLayouts() {
  currentLayouts = JSON.parse(JSON.stringify(defaultLayouts));

  applyAllLayouts();

  if (selectedElement) {
    updateInputs();
  }

  setStatus('기본 배치로 복원했습니다. 저장 버튼을 눌러야 시트에도 반영됩니다.');
}

// 이벤트 연결
select.addEventListener('change', selectElement);
applyButton.addEventListener('click', applyChanges);
saveButton.addEventListener('click', saveLayouts);
resetButton.addEventListener('click', resetLayouts);

// iframe 로딩 완료
frame.addEventListener('load', async () => {
  try {
    collectDefaultLayouts();
    resizePreview();

    await loadLayouts();
  } catch (error) {
    setStatus(`초기화 실패: ${error.message}`, true);
  }
});

// 화면 크기 변경 대응
window.addEventListener('resize', resizePreview);
