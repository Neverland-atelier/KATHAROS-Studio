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
// MOTOR TELEA INPAINTING (Estándar OpenCV • Instantáneo)
// ==========================================
cleanBtn.addEventListener("click", () => {
  const w = imgCanvas.width;
  const h = imgCanvas.height;
  const maskData = maskCtx.getImageData(0, 0, w, h).data;

  let minX = w, minY = h, maxX = 0, maxY = 0, hasMask = false;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (maskData[(y * w + x) * 4 + 3] > 0) {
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

  const brushRealSize = Math.max(12, Math.round(parseInt(brushSizeInput.value) * (imgCanvas.width / imgCanvas.getBoundingClientRect().width)));
  const pad = Math.max(30, brushRealSize);
  const rx = Math.max(0, minX - pad);
  const ry = Math.max(0, minY - pad);
  const rw = Math.min(w - rx, (maxX - minX) + pad * 2);
  const rh = Math.min(h - ry, (maxY - minY) + pad * 2);

  const cropImg = imgCtx.getImageData(rx, ry, rw, rh);
  const cropMaskData = maskCtx.getImageData(rx, ry, rw, rh).data;
  const data = cropImg.data;
  const size = rw * rh;

  // Estados Telea: 0 = KNOWN (sano), 1 = BAND (borde activo), 2 = INSIDE (por limpiar)
  const flag = new Uint8Array(size);
  const dist = new Float32Array(size);
  dist.fill(1e6);

  // Máscara inicial + dilatación de 5px para comer halos JPG rojos/oscuros
  let rawMask = new Uint8Array(size);
  for (let i = 0; i < size; i++) {
    if (cropMaskData[i * 4 + 3] > 0) rawMask[i] = 1;
  }
  const dilSteps = Math.min(18, Math.max(6, Math.round(brushRealSize * 0.22)));
  for (let d = 0; d < dilSteps; d++) {
    const dil = new Uint8Array(rawMask);
    for (let y = 0; y < rh; y++) {
      for (let x = 0; x < rw; x++) {
        const idx = y * rw + x;
        if (rawMask[idx] === 1) {
          if (x > 0) dil[idx - 1] = 1;
          if (x < rw - 1) dil[idx + 1] = 1;
          if (y > 0) dil[idx - rw] = 1;
          if (y < rh - 1) dil[idx + rw] = 1;
        }
      }
    }
    rawMask = dil;
  }

  const originalMask = new Uint8Array(rawMask);
  const band = [];

  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      const idx = y * rw + x;
      if (rawMask[idx] === 0) {
        flag[idx] = 0;
        dist[idx] = 0;
      } else {
        flag[idx] = 2;
      }
    }
  }

  // Inicializar frontera (BAND) con los píxeles INSIDE que tocan píxeles KNOWN
  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      const idx = y * rw + x;
      if (flag[idx] === 2) {
        if ((x > 0 && flag[idx - 1] === 0) ||
            (x < rw - 1 && flag[idx + 1] === 0) ||
            (y > 0 && flag[idx - rw] === 0) ||
            (y < rh - 1 && flag[idx + rw] === 0)) {
          flag[idx] = 1;
          dist[idx] = 1;
          band.push(idx);
        }
      }
    }
  }

  // Medir micro-grano del papel/fondo sano para que no quede liso
  let grainSum = 0, grainSamples = 0;
  for (let y = 1; y < rh - 1; y++) {
    for (let x = 1; x < rw - 1; x++) {
      const idx = y * rw + x;
      if (flag[idx] === 0 && flag[idx - 1] === 0) {
        const p1 = idx * 4, p2 = (idx - 1) * 4;
        grainSum += Math.abs(data[p1] - data[p2]);
        grainSamples++;
      }
    }
  }
  const grainAmp = grainSamples > 0 ? Math.min(8, (grainSum / grainSamples) * 0.7) : 2;

  const radius = Math.min(22, Math.max(8, Math.round(brushRealSize * 0.35))); // Radio de muestreo Telea

  // Propagación Fast Marching desde el borde hacia el centro
  while (band.length > 0) {
    // Extraer el píxel de la frontera con menor distancia (más pegado al borde sano)
    let minIdxInBand = 0;
    for (let i = 1; i < band.length; i++) {
      if (dist[band[i]] < dist[band[minIdxInBand]]) {
        minIdxInBand = i;
      }
    }
    const idx = band[minIdxInBand];
    band[minIdxInBand] = band[band.length - 1];
    band.pop();

    flag[idx] = 0; // Ahora pasa a ser KNOWN
    const cx = idx % rw;
    const cy = (idx / rw) | 0;

    // Calcular gradiente de distancia (dirección hacia adentro)
    const dL = cx > 0 ? dist[idx - 1] : dist[idx];
    const dR = cx < rw - 1 ? dist[idx + 1] : dist[idx];
    const dU = cy > 0 ? dist[idx - rw] : dist[idx];
    const dD = cy < rh - 1 ? dist[idx + rw] : dist[idx];
    const gradX = (dR - dL) * 0.5;
    const gradY = (dD - dU) * 0.5;

    let rSum = 0, gSum = 0, bSum = 0, wSum = 0;

    for (let dy = -radius; dy <= radius; dy++) {
      const ny = cy + dy;
      if (ny < 0 || ny >= rh) continue;
      for (let dx = -radius; dx <= radius; dx++) {
        const nx = cx + dx;
        if (nx < 0 || nx >= rw) continue;
        const nIdx = ny * rw + nx;

        if (flag[nIdx] === 0 && (dx !== 0 || dy !== 0)) {
          const r2 = dx * dx + dy * dy;
          if (r2 > radius * radius) continue;

          const len = Math.sqrt(r2);
          // Peso direccional Telea (favorece continuar líneas/bordes rectos)
          const dirWeight = Math.abs((dx * gradX + dy * gradY) / len) + 0.15;
          // Peso por distancia geométrica
          const dstWeight = 1.0 / (r2 * len);
          // Peso por nivel de curva
          const levWeight = 1.0 / (1.0 + Math.abs(dist[nIdx] - dist[idx]));

          const weight = dirWeight * dstWeight * levWeight;
          const p = nIdx * 4;
          rSum += data[p] * weight;
          gSum += data[p + 1] * weight;
          bSum += data[p + 2] * weight;
          wSum += weight;
        }
      }
    }

    if (wSum > 0) {
      const p = idx * 4;
      const noise = (Math.random() - 0.5) * grainAmp;
      data[p] = Math.min(255, Math.max(0, (rSum / wSum) + noise));
      data[p + 1] = Math.min(255, Math.max(0, (gSum / wSum) + noise));
      data[p + 2] = Math.min(255, Math.max(0, (bSum / wSum) + noise));
    }

    // Expandir frontera a vecinos INSIDE (2)
    const n4 = [
      cx > 0 ? idx - 1 : -1,
      cx < rw - 1 ? idx + 1 : -1,
      cy > 0 ? idx - rw : -1,
      cy < rh - 1 ? idx + rw : -1
    ];

    for (let nIdx of n4) {
      if (nIdx !== -1 && flag[nIdx] === 2) {
        flag[nIdx] = 1;
        dist[nIdx] = dist[idx] + 1;
        band.push(nIdx);
      }
    }
  }

  // Difuminado sutil de 1 pasada en el borde de la máscara para integración invisible
  const copy = new Uint8ClampedArray(data);
  for (let y = 1; y < rh - 1; y++) {
    for (let x = 1; x < rw - 1; x++) {
      const idx = y * rw + x;
      if (originalMask[idx] === 1) {
        const p = idx * 4;
        const pL = (idx - 1) * 4, pR = (idx + 1) * 4;
        const pU = (idx - rw) * 4, pD = (idx + rw) * 4;
        data[p] = (copy[p] * 4 + copy[pL] + copy[pR] + copy[pU] + copy[pD]) / 8;
        data[p + 1] = (copy[p + 1] * 4 + copy[pL + 1] + copy[pR + 1] + copy[pU + 1] + copy[pD + 1]) / 8;
        data[p + 2] = (copy[p + 2] * 4 + copy[pL + 2] + copy[pR + 2] + copy[pU + 2] + copy[pD + 2]) / 8;
      }
    }
  }

  imgCtx.putImageData(cropImg, rx, ry);
  maskCtx.clearRect(0, 0, w, h);
  undoStack.push(imgCtx.getImageData(0, 0, w, h));
  updateDownloadLink();
  showToast("✨ Limpiado con motor Telea");
});

function updateDownloadLink() {
  downloadCleanBtn.href = imgCanvas.toDataURL('image/png');
}
