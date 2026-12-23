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

  if (engineMode.value === "paint") {
    const radius = size / 2;
    const grad = imgCtx.createRadialGradient(x, y, radius * 0.25, x, y, radius);
    grad.addColorStop(0, `rgba(${pickedColor.r}, ${pickedColor.g}, ${pickedColor.b}, 0.85)`);
    grad.addColorStop(1, `rgba(${pickedColor.r}, ${pickedColor.g}, ${pickedColor.b}, 0)`);

    imgCtx.fillStyle = grad;
    imgCtx.beginPath();
    imgCtx.arc(x, y, radius, 0, Math.PI * 2);
    imgCtx.fill();
    return;
  }

  maskCtx.lineWidth = size;
  maskCtx.lineCap = "round";
  maskCtx.lineJoin = "round";
  maskCtx.strokeStyle = document.body.classList.contains("theme-studio") ? "#38bdf8" : "#ff2a00";
  maskCtx.lineTo(x, y);
  maskCtx.stroke();
  maskCtx.beginPath();
  maskCtx.moveTo(x, y);
}

resetMaskBtn.addEventListener("click", () => {
  maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
  showToast("Trazo eliminado");
});

function undoLastChange() {
  if (undoStack.length > 1) {
    undoStack.pop();
    const prev = undoStack[undoStack.length - 1];
    imgCtx.putImageData(prev, 0, 0);
    updateDownloadLink();
    showToast("Cambio deshecho");
  } else {
    showToast("No hay más pasos para deshacer");
  }
}

undoBtn.addEventListener("click", undoLastChange);

window.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    if (workspaceArea.style.display !== "none") {
      e.preventDefault();
      undoLastChange();
    }
  }
});

newImgBtn.addEventListener("click", () => {
  workspaceArea.style.display = "none";
  eraserDrop.style.display = "block";
  eraserInput.value = "";
});

holdCompareBtn.addEventListener("mousedown", () => {
  if (!originalImageData) return;
  beforeCompareData = imgCtx.getImageData(0, 0, imgCanvas.width, imgCanvas.height);
  imgCtx.putImageData(originalImageData, 0, 0);
});

window.addEventListener("mouseup", () => {
  if (beforeCompareData) {
    imgCtx.putImageData(beforeCompareData, 0, 0);
    beforeCompareData = null;
  }
});

// ==========================================
// MOTOR RÁPIDO CONTENT-AWARE (0 MB • Cero Lag)
// ==========================================
cleanBtn.addEventListener("click", () => {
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
    showToast("Pinta primero encima del texto o marca");
    return;
  }

  const pad = 40;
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

  // Dilatar 6px para cubrir cualquier halo rojo/blanco alrededor de las letras
  for (let d = 0; d < 6; d++) {
    const dilated = new Uint8Array(mask);
    for (let y = 0; y < rh; y++) {
      for (let x = 0; x < rw; x++) {
        const idx = y * rw + x;
        if (mask[idx] === 1) {
          if (x > 0) dilated[idx - 1] = 1;
          if (x < rw - 1) dilated[idx + 1] = 1;
          if (y > 0) dilated[idx - rw] = 1;
          if (y < rh - 1) dilated[idx + rw] = 1;
        }
      }
    }
    mask = dilated;
  }

  const originalMask = new Uint8Array(mask);

  // Relleno por búsqueda de parches 5x5 sanos (no mezcla colores opuestos)
  const patchRadius = 2;
  const searchRadius = 24;
  let remaining = true;
  let pass = 0;
  const maxPasses = Math.max(rw, rh) * 2;

  while (remaining && pass < maxPasses) {
    remaining = false;
    pass++;
    const nextMask = new Uint8Array(mask);

    for (let y = 0; y < rh; y++) {
      for (let x = 0; x < rw; x++) {
        const idx = y * rw + x;
        if (mask[idx] === 1) {
          // Verificar si tiene al menos 2 vecinos sanos en 3x3
          let knownCount = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const nx = x + dx, ny = y + dy;
              if (nx >= 0 && nx < rw && ny >= 0 && ny < rh && mask[ny * rw + nx] === 0) {
                knownCount++;
              }
            }
          }

          if (knownCount >= 2) {
            // Buscar el parche 5x5 sano más parecido en el entorno
            let bestErr = Infinity;
            let bestR = 0, bestG = 0, bestB = 0;

            for (let sy = Math.max(patchRadius, y - searchRadius); sy <= Math.min(rh - 1 - patchRadius, y + searchRadius); sy += 2) {
              for (let sx = Math.max(patchRadius, x - searchRadius); sx <= Math.min(rw - 1 - patchRadius, x + searchRadius); sx += 2) {
                // Asegurar que el parche candidato esté 100% fuera de la máscara original
                let isCleanPatch = true;
                for (let py = -patchRadius; py <= patchRadius; py++) {
                  for (let px = -patchRadius; px <= patchRadius; px++) {
                    if (originalMask[(sy + py) * rw + (sx + px)] === 1) {
                      isCleanPatch = false;
                      break;
                    }
                  }
                  if (!isCleanPatch) break;
                }
                if (!isCleanPatch) continue;

                // Comparar píxeles ya conocidos alrededor de (x,y) contra (sx,sy)
                let err = 0;
                let compared = 0;
                for (let py = -patchRadius; py <= patchRadius; py++) {
                  const ty = y + py;
                  if (ty < 0 || ty >= rh) continue;
                  for (let px = -patchRadius; px <= patchRadius; px++) {
                    const tx = x + px;
                    if (tx < 0 || tx >= rw) continue;
                    const tIdx = ty * rw + tx;
                    if (mask[tIdx] === 0) {
                      const sIdx = (sy + py) * rw + (sx + px);
                      const tp = tIdx * 4;
                      const sp = sIdx * 4;
                      err += Math.abs(data[tp] - data[sp]) + Math.abs(data[tp + 1] - data[sp + 1]) + Math.abs(data[tp + 2] - data[sp + 2]);
                      compared++;
                    }
                  }
                }

                if (compared > 0) {
                  const avgErr = err / compared;
                  if (avgErr < bestErr) {
                    bestErr = avgErr;
                    const centerP = (sy * rw + sx) * 4;
                    bestR = data[centerP];
                    bestG = data[centerP + 1];
                    bestB = data[centerP + 2];
                  }
                }
              }
            }

            const p = idx * 4;
            if (bestErr < Infinity) {
              data[p] = bestR;
              data[p + 1] = bestG;
              data[p + 2] = bestB;
            }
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
  showToast("✨ Selección limpiada al instante");
});

function updateDownloadLink() {
  downloadCleanBtn.href = imgCanvas.toDataURL('image/png');
}
