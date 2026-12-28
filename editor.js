
const CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbwyChQxzxD4ILADE4c9NuwtXPt8K6WRIxmPOMAt3bb4QTf-u3USlUzzy-pxQi1PD-sd/exec',
  ACCESS_KEY: 'ChickenGame_Layout_2026!dlrpakwsk',
  OVERLAY_WIDTH: 1920,
  OVERLAY_HEIGHT: 1080
};

const ELEMENTS = {
  'match-info': '경기 정보',
  'scoreboard': '점수판',
  'set-info': '세트 정보',
  'map-area': '맵 영역',
  'current-bans-a': 'A팀 영웅 밴',
  'current-bans-b': 'B팀 영웅 밴'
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
let selectionBox = null;
let dragState = null;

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

// 미리보기 배율
function getPreviewScale() {
  return frame.getBoundingClientRect().width / CONFIG.OVERLAY_WIDTH;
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

// 선택 테두리 생성
function createSelectionTools() {
  const doc = getOverlayDocument();
  const overlay = doc.getElementById('overlay');

  if (!overlay) return;

  selectionBox = doc.createElement('div');
  selectionBox.id = 'editor-selection-box';

  selectionBox.style.cssText = `
    position: absolute;
    display: none;
    border: 2px solid #f5c542;
    box-sizing: border-box;
    pointer-events: none;
    z-index: 999999;
  `;

  const positions = ['nw', 'ne', 'sw', 'se'];

  positions.forEach(position => {
    const handle = doc.createElement('div');

    handle.dataset.handle = position;

    handle.style.cssText = `
      position: absolute;
      width: 14px;
      height: 14px;
      background: #f5c542;
      border: 2px solid #ffffff;
      border-radius: 3px;
      pointer-events: auto;
      z-index: 1000000;
    `;

    if (position.includes('n')) handle.style.top = '-7px';
    if (position.includes('s')) handle.style.bottom = '-7px';
    if (position.includes('w')) handle.style.left = '-7px';
    if (position.includes('e')) handle.style.right = '-7px';

    handle.style.cursor =
      position === 'nw' || position === 'se'
        ? 'nwse-resize'
        : 'nesw-resize';

    handle.addEventListener('pointerdown', event => {
      startDrag(event, 'resize', position);
    });

    selectionBox.appendChild(handle);
  });

  overlay.appendChild(selectionBox);
}

// 선택 테두리 갱신
function updateSelectionBox() {
  if (!selectionBox || !selectedElement) return;

  const layout = currentLayouts[selectedElement];

  if (!layout || layout.visible === false) {
    selectionBox.style.display = 'none';
    return;
  }

  selectionBox.style.display = 'block';
  selectionBox.style.left = `${layout.x}px`;
  selectionBox.style.top = `${layout.y}px`;
  selectionBox.style.width = `${layout.width}px`;
  selectionBox.style.height = `${layout.height}px`;
}

// 입력창 갱신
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
    if (selectionBox) selectionBox.style.display = 'none';
    setStatus('편집할 요소를 선택해 주세요.');
    return;
  }

  updateInputs();
  updateSelectionBox();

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
    updateSelectionBox();

    setStatus('미리보기에 변경 사항을 적용했습니다.');
  } catch (error) {
    setStatus(error.message, true);
  }
}

// 드래그 시작

function startDrag(event, type, handle = null) {
  if (!selectedElement) return;

  event.preventDefault();
  event.stopPropagation();

  const layout = currentLayouts[selectedElement];

  if (!layout) return;

  dragState = {
    type,
    handle,
    startX: event.clientX,
    startY: event.clientY,
    scale: getPreviewScale(),
    original: { ...layout },
    aspectRatio: layout.width / layout.height,
    axisLock: null
  };

  setStatus(
    type === 'move'
      ? '이동 중... Ctrl을 누르면 이동 축이 고정됩니다.'
      : '크기 조절 중... Ctrl을 누르면 비율이 유지됩니다.'
  );
}

// 드래그 중 좌표 계산

function handleDragMove(event) {
  if (!dragState || !selectedElement) return;

  const dx = (event.clientX - dragState.startX) / dragState.scale;
  const dy = (event.clientY - dragState.startY) / dragState.scale;

  const original = dragState.original;
  const next = { ...original };
  const ctrl = event.ctrlKey;

  if (dragState.type === 'move') {
    let moveX = dx;
    let moveY = dy;

    if (ctrl) {
      if (!dragState.axisLock && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
        dragState.axisLock =
          Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      }

      if (dragState.axisLock === 'x') {
        moveY = 0;
      } else if (dragState.axisLock === 'y') {
        moveX = 0;
      }
    } else {
      dragState.axisLock = null;
    }

    next.x = Math.round(
      Math.max(
        0,
        Math.min(
          CONFIG.OVERLAY_WIDTH - original.width,
          original.x + moveX
        )
      )
    );

    next.y = Math.round(
      Math.max(
        0,
        Math.min(
          CONFIG.OVERLAY_HEIGHT - original.height,
          original.y + moveY
        )
      )
    );
  }

  if (dragState.type === 'resize') {
    const handle = dragState.handle;

    if (!ctrl) {
      if (handle.includes('e')) {
        next.width = Math.round(
          Math.max(
            20,
            Math.min(
              CONFIG.OVERLAY_WIDTH - original.x,
              original.width + dx
            )
          )
        );
      }

      if (handle.includes('s')) {
        next.height = Math.round(
          Math.max(
            20,
            Math.min(
              CONFIG.OVERLAY_HEIGHT - original.y,
              original.height + dy
            )
          )
        );
      }

      if (handle.includes('w')) {
        const newX = Math.max(0, Math.min(
          original.x + original.width - 20,
          original.x + dx
        ));

        next.x = Math.round(newX);
        next.width = Math.round(
          original.width + original.x - newX
        );
      }

      if (handle.includes('n')) {
        const newY = Math.max(0, Math.min(
          original.y + original.height - 20,
          original.y + dy
        ));

        next.y = Math.round(newY);
        next.height = Math.round(
          original.height + original.y - newY
        );
      }
    } else {
      // Ctrl: 기존 가로세로 비율 유지
      const ratio = dragState.aspectRatio;

      const anchorX = handle.includes('w')
        ? original.x + original.width
        : original.x;

      const anchorY = handle.includes('n')
        ? original.y + original.height
        : original.y;

      const widthChange = handle.includes('e') ? dx : -dx;
      const heightChange = handle.includes('s') ? dy : -dy;

      const useWidth =
        Math.abs(widthChange / original.width) >=
        Math.abs(heightChange / original.height);

      let width = useWidth
        ? original.width + widthChange
        : (original.height + heightChange) * ratio;

      width = Math.max(20, width);

      // 반대쪽 모서리를 기준으로 화면 범위 제한
      const maxWidthX = handle.includes('w')
        ? anchorX
        : CONFIG.OVERLAY_WIDTH - anchorX;

      const maxHeightY = handle.includes('n')
        ? anchorY
        : CONFIG.OVERLAY_HEIGHT - anchorY;

      const maxWidth = Math.min(
        maxWidthX,
        maxHeightY * ratio
      );

      width = Math.min(width, maxWidth);

      const height = width / ratio;

      next.width = Math.round(width);
      next.height = Math.round(height);

      next.x = Math.round(
        handle.includes('w') ? anchorX - width : anchorX
      );

      next.y = Math.round(
        handle.includes('n') ? anchorY - height : anchorY
      );
    }
  }

  currentLayouts[selectedElement] = next;

  applyLayout(next);
  updateSelectionBox();
  updateInputs();
}


// 드래그 종료
function handleDragEnd() {
  if (!dragState) return;

  dragState = null;

  setStatus('변경 사항이 적용됐습니다. 저장 버튼을 눌러 저장하세요.');
}

// 요소 드래그 이벤트 연결
function setupElementDragging() {
  Object.keys(ELEMENTS).forEach(id => {
    const element = getElement(id);

    if (!element) return;

    element.addEventListener('pointerdown', event => {
      if (event.target.closest('#editor-selection-box')) return;

      selectedElement = id;
      select.value = id;

      updateInputs();
      updateSelectionBox();

      startDrag(event, 'move');
    });
  });

  const doc = getOverlayDocument();

  doc.addEventListener('pointermove', handleDragMove);
  doc.addEventListener('pointerup', handleDragEnd);
  doc.addEventListener('pointercancel', handleDragEnd);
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
    updateSelectionBox();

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
  updateSelectionBox();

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

    createSelectionTools();
    setupElementDragging();

    await loadLayouts();
  } catch (error) {
    setStatus(`초기화 실패: ${error.message}`, true);
  }
});

// 화면 크기 변경 대응
window.addEventListener('resize', resizePreview);
