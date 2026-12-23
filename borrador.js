const eraserDrop = document.getElementById('eraser-drop');
const eraserInput = document.getElementById('eraser-input');
const workspaceArea = document.getElementById('workspace-area');
const canvasWrap = document.getElementById('canvas-wrap');
const imgCanvas = document.getElementById('image-canvas');
const maskCanvas = document.getElementById('mask-canvas');
const imgCtx = imgCanvas.getContext('2d', { willReadFrequently: true });
const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });

const brushSizeInput = document.getElementById('brush-size');
const brushVal = document.getElementById('brush-val');
const brushCursor = document.getElementById('brush-cursor');
const engineMode = document.getElementById('engine-mode');
const eyedropperBtn = document.getElementById('eyedropper-btn');
const pickedColorDot = document.getElementById('picked-color-dot');

const undoBtn = document.getElementById('undo-btn');
const resetMaskBtn = document.getElementById('reset-mask-btn');
const newImgBtn = document.getElementById('new-img-btn');
const holdCompareBtn = document.getElementById('hold-compare-btn');
const cleanBtn = document.getElementById('clean-btn');
const downloadCleanBtn = document.getElementById('download-clean-btn');
const toastEl = document.getElementById('toast');

let isDrawing = false;
let isPickingColor = false;
let pickedColor = { r: 17, g: 17, b: 17, hex: '#111111' };
let originalImageData = null;
let beforeCompareData = null;
let undoStack = [];

// Tema + Favicon Dinámico
const themeToggle = document.getElementById('theme-toggle');
const themeLabel = document.getElementById('theme-label');

function updateFavicon(theme) {
  const fav = document.getElementById('dynamic-favicon');
  if (!fav) return;
  const c1 = theme === 'studio' ? '#0ea5e9' : '#e11900';
  const c2 = theme === 'studio' ? '#f59e0b' : '#7e00bf';

  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 32, 32);
  grad.addColorStop(0, c1);
  grad.addColorStop(1, c2);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(0, 0, 32, 32, 8);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(7, 11); ctx.lineTo(7, 7); ctx.lineTo(11, 7);
  ctx.moveTo(21, 7); ctx.lineTo(25, 7); ctx.lineTo(25, 11);
  ctx.moveTo(25, 21); ctx.lineTo(25, 25); ctx.lineTo(21, 25);
  ctx.moveTo(11, 25); ctx.lineTo(7, 25); ctx.lineTo(7, 21);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(16, 9.5);
  ctx.lineTo(17.8, 14.2);
  ctx.lineTo(22.5, 16);
  ctx.lineTo(17.8, 17.8);
  ctx.lineTo(16, 22.5);
  ctx.lineTo(14.2, 17.8);
  ctx.lineTo(9.5, 16);
  ctx.lineTo(14.2, 14.2);
  ctx.closePath();
  ctx.fill();

  fav.href = canvas.toDataURL('image/png');
}

function applyTheme(theme) {
  if (theme === 'studio') {
    document.body.classList.add('theme-studio');
    themeLabel.textContent = 'Studio Cyan';
  } else {
    document.body.classList.remove('theme-studio');
    themeLabel.textContent = 'Neon / Chic';
  }
  updateFavicon(theme);
}
applyTheme(localStorage.getItem('pixelshift-theme') || 'neon');

themeToggle.addEventListener('click', () => {
  document.body.classList.remove('theme-transitioning');
  void document.body.offsetWidth;
  document.body.classList.add('theme-transitioning');

  const next = document.body.classList.contains('theme-studio') ? 'neon' : 'studio';
  localStorage.setItem('pixelshift-theme', next);
  applyTheme(next);
});

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}
brushSizeInput.addEventListener('input', () => {
  brushVal.textContent = brushSizeInput.value;
  updateCursorSize();
});

function updateCursorSize() {
  const rect = imgCanvas.getBoundingClientRect();
  const scale = rect.width ? (rect.width / imgCanvas.width) : 1;
  const visualSize = Math.max(8, brushSizeInput.value * scale);
  brushCursor.style.width = `${visualSize}px`;
  brushCursor.style.height = `${visualSize}px`;
}

eyedropperBtn.addEventListener('click', () => {
  isPickingColor = true;
  canvasWrap.style.cursor = 'crosshair';
  brushCursor.style.display = 'none';
  showToast('Haz clic sobre el color del fondo o ropa que quieres copiar');
});

eraserDrop.addEventListener('click', () => eraserInput.click());
eraserDrop.addEventListener('dragover', (e) => { e.preventDefault(); eraserDrop.classList.add('dragover'); });
eraserDrop.addEventListener('dragleave', () => eraserDrop.classList.remove('dragover'));
eraserDrop.addEventListener('drop', (e) => {
  e.preventDefault();
  eraserDrop.classList.remove('dragover');
  if (e.dataTransfer.files[0]) loadImageToStudio(e.dataTransfer.files[0]);
});

eraserInput.addEventListener('change', (e) => {
  if (e.target.files[0]) loadImageToStudio(e.target.files[0]);
});

window.addEventListener('paste', (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  for (let item of items) {
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) loadImageToStudio(file);
      break;
    }
  }
});

function loadImageToStudio(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    imgCanvas.width = img.width;
    imgCanvas.height = img.height;
    maskCanvas.width = img.width;
    maskCanvas.height = img.height;

    imgCtx.drawImage(img, 0, 0);
    maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);

    originalImageData = imgCtx.getImageData(0, 0, imgCanvas.width, imgCanvas.height);
    undoStack = [originalImageData];

    eraserDrop.style.display = 'none';
    workspaceArea.style.display = 'block';
    syncMaskPosition();
    updateDownloadLink();
    URL.revokeObjectURL(url);
    showToast('Imagen lista. Usa el gotero o el borrador automático.');
  };
  img.src = url;
}

function syncMaskPosition() {
  const rect = imgCanvas.getBoundingClientRect();
  maskCanvas.style.width = `${rect.width}px`;
  maskCanvas.style.height = `${rect.height}px`;
  updateCursorSize();
}

window.addEventListener('resize', syncMaskPosition);

function getCanvasCoords(clientX, clientY) {
  const rect = imgCanvas.getBoundingClientRect();
  const scaleX = imgCanvas.width / rect.width;
  const scaleY = imgCanvas.height / rect.height;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY
  };
}

canvasWrap.addEventListener('mouseenter', () => {
  if (!isPickingColor) {
    brushCursor.style.display = 'block';
    updateCursorSize();
  }
});

canvasWrap.addEventListener('mouseleave', () => {
  brushCursor.style.display = 'none';
  isDrawing = false;
});

canvasWrap.addEventListener('mousemove', (e) => {
  if (isPickingColor) return;
  brushCursor.style.left = `${e.clientX}px`;
  brushCursor.style.top = `${e.clientY}px`;
  if (!isDrawing) return;
  drawStroke(e.clientX, e.clientY);
});

canvasWrap.addEventListener('mousedown', (e) => {
  const { x, y } = getCanvasCoords(e.clientX, e.clientY);

  if (isPickingColor) {
    const pixel = imgCtx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
    const hex = '#' + [pixel[0], pixel[1], pixel[2]].map(v => v.toString(16).padStart(2, '0')).join('');
    pickedColor = { r: pixel[0], g: pixel[1], b: pixel[2], hex };
    pickedColorDot.style.background = hex;
    brushCursor.style.background = hex;

    isPickingColor = false;
    canvasWrap.style.cursor = 'none';
    brushCursor.style.display = 'block';
    engineMode.value = 'paint';
    maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    showToast(`Color capturado (${hex}). Pinta encima del texto.`);
    return;
  }

  isDrawing = true;
  if (engineMode.value === 'paint') {
    imgCtx.beginPath();
  } else {
    maskCtx.beginPath();
  }
  drawStroke(e.clientX, e.clientY);
});

window.addEventListener('mouseup', () => {
  if (isDrawing && engineMode.value === 'paint') {
    undoStack.push(imgCtx.getImageData(0, 0, imgCanvas.width, imgCanvas.height));
    updateDownloadLink();
  }
  isDrawing = false;
  imgCtx.beginPath();
  maskCtx.beginPath();
});
function drawStroke(clientX, clientY) {
  const { x, y } = getCanvasCoords(clientX, clientY);
  const size = parseInt(brushSizeInput.value);

  if (engineMode.value === 'paint') {
    imgCtx.lineWidth = size;
    imgCtx.lineCap = 'round';
    imgCtx.lineJoin = 'round';
    imgCtx.strokeStyle = pickedColor.hex;
    imgCtx.lineTo(x, y);
    imgCtx.stroke();
    imgCtx.beginPath();
    imgCtx.moveTo(x, y);
    return;
  }

  maskCtx.lineWidth = size;
  maskCtx.lineCap = 'round';
  maskCtx.lineJoin = 'round';
  maskCtx.strokeStyle = document.body.classList.contains('theme-studio') ? '#38bdf8' : '#ff2a00';
  maskCtx.lineTo(x, y);
  maskCtx.stroke();
  maskCtx.beginPath();
  maskCtx.moveTo(x, y);
}

resetMaskBtn.addEventListener('click', () => {
  maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
  showToast('Trazo eliminado');
});

function undoLastChange() {
  if (undoStack.length > 1) {
    undoStack.pop();
    const prev = undoStack[undoStack.length - 1];
    imgCtx.putImageData(prev, 0, 0);
    updateDownloadLink();
    showToast('Cambio deshecho');
  } else {
    showToast('No hay más pasos para deshacer');
  }
}

undoBtn.addEventListener('click', undoLastChange);

window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    if (workspaceArea.style.display !== 'none') {
      e.preventDefault();
      undoLastChange();
    }
  }
});

newImgBtn.addEventListener('click', () => {
  workspaceArea.style.display = 'none';
  eraserDrop.style.display = 'block';
  eraserInput.value = '';
});

holdCompareBtn.addEventListener('mousedown', () => {
  if (!originalImageData) return;
  beforeCompareData = imgCtx.getImageData(0, 0, imgCanvas.width, imgCanvas.height);
  imgCtx.putImageData(originalImageData, 0, 0);
});

window.addEventListener('mouseup', () => {
  if (beforeCompareData) {
    imgCtx.putImageData(beforeCompareData, 0, 0);
    beforeCompareData = null;
  }
});

cleanBtn.addEventListener('click', () => {
  const w = imgCanvas.width;
  const h = imgCanvas.height;
  const maskData = maskCtx.getImageData(0, 0, w, h).data;

  let minX = w, minY = h, maxX = 0, maxY = 0, hasMask = false;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (maskData[(y * w + x) * 4 + 3] > 5) {
        hasMask = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!hasMask) {
    showToast('Pinta primero o usa el gotero para retocar sobre sujetos');
    return;
  }

  const pad = 16;
  const rx = Math.max(0, minX - pad);
  const ry = Math.max(0, minY - pad);
  const rw = Math.min(w - rx, (maxX - minX) + pad * 2);
  const rh = Math.min(h - ry, (maxY - minY) + pad * 2);

  const cropImg = imgCtx.getImageData(rx, ry, rw, rh);
  const cropMaskData = maskCtx.getImageData(rx, ry, rw, rh).data;
  const data = cropImg.data;
  let mask = new Uint8Array(rw * rh);

  for (let i = 0; i < rw * rh; i++) {
    if (cropMaskData[i * 4 + 3] > 5) mask[i] = 1;
  }

  for (let d = 0; d < 3; d++) {
    const dilated = new Uint8Array(mask);
    for (let y = 1; y < rh - 1; y++) {
      for (let x = 1; x < rw - 1; x++) {
        const idx = y * rw + x;
        if (mask[idx] === 1) {
          dilated[idx - 1] = 1;
          dilated[idx + 1] = 1;
          dilated[idx - rw] = 1;
          dilated[idx + rw] = 1;
        }
      }
    }
    mask = dilated;
  }

  const neighbors = [
    [-1, 0, 1.0], [1, 0, 1.0], [0, -1, 1.0], [0, 1, 1.0],
    [-1, -1, 0.7], [1, -1, 0.7], [-1, 1, 0.7], [1, 1, 0.7]
  ];

  let remaining = true;
  let pass = 0;
  const maxPasses = Math.max(rw, rh);

  while (remaining && pass < maxPasses) {
    remaining = false;
    pass++;
    const nextMask = new Uint8Array(mask);

    for (let y = 1; y < rh - 1; y++) {
      for (let x = 1; x < rw - 1; x++) {
        const idx = y * rw + x;
        if (mask[idx] === 1) {
          let r = 0, g = 0, b = 0, ws = 0;
          for (let [dx, dy, weight] of neighbors) {
            const nIdx = (y + dy) * rw + (x + dx);
            if (mask[nIdx] === 0) {
              const p = nIdx * 4;
              r += data[p] * weight;
              g += data[p + 1] * weight;
              b += data[p + 2] * weight;
              ws += weight;
            }
          }

          if (ws > 0) {
            const p = idx * 4;
            data[p] = r / ws;
            data[p + 1] = g / ws;
            data[p + 2] = b / ws;
            nextMask[idx] = 0;
          } else {
            remaining = true;
          }
        }
      }
    }
    mask.set(nextMask);
  }

  imgCtx.putImageData(cropImg, rx, ry);
  maskCtx.clearRect(0, 0, w, h);
  undoStack.push(imgCtx.getImageData(0, 0, w, h));
  updateDownloadLink();
  showToast('Selección limpiada');
});

function updateDownloadLink() {
  downloadCleanBtn.href = imgCanvas.toDataURL('image/png');
}
