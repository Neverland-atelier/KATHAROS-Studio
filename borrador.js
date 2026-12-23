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
// MOTOR NEURONAL LaMa (ONNX Runtime Web)
// ==========================================
const LAMA_MODEL_URL = "https://huggingface.co/CyberTimon/RapidRAW-Models/resolve/main/lama_fp16.onnx";
let lamaSession = null;

async function getLamaSession() {
  if (lamaSession) return lamaSession;

  const statusBar = document.getElementById("ai-status-bar");
  const statusText = document.getElementById("ai-status-text");
  const progressEl = document.getElementById("ai-progress");

  if (statusBar) statusBar.style.display = "flex";
  if (statusText) statusText.textContent = "🧠 Descargando LaMa IA (112 MB, se guarda en caché)...";

  let modelBuffer;
  const cacheName = "katharos-ai-models-v2";

  try {
    const cache = await caches.open(cacheName);
    const cachedResp = await cache.match(LAMA_MODEL_URL);

    if (cachedResp) {
      if (statusText) statusText.textContent = "⚡ Cargando LaMa desde caché local...";
      if (progressEl) progressEl.value = 100;
      modelBuffer = await cachedResp.arrayBuffer();
    } else {
      const response = await fetch(LAMA_MODEL_URL);
      if (!response.ok) throw new Error("HTTP " + response.status);

      const contentLength = +response.headers.get("Content-Length") || 117000000;
      const reader = response.body.getReader();
      let received = 0;
      const chunks = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.length;
        if (progressEl) {
          const pct = Math.min(99, Math.round((received / contentLength) * 100));
          progressEl.value = pct;
          statusText.textContent = `🧠 Descargando LaMa IA: ${pct}% (${(received/1048576).toFixed(1)} MB)...`;
        }
      }

      const fullArray = new Uint8Array(received);
      let pos = 0;
      for (const chunk of chunks) {
        fullArray.set(chunk, pos);
        pos += chunk.length;
      }
      modelBuffer = fullArray.buffer;

      await cache.put(LAMA_MODEL_URL, new Response(modelBuffer, {
        headers: { "Content-Type": "application/octet-stream" }
      }));
    }

    if (statusText) statusText.textContent = "⚙️ Inicializando motor neuronal...";
    ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";

    try {
      lamaSession = await ort.InferenceSession.create(modelBuffer, { executionProviders: ["webgpu"] });
    } catch {
      lamaSession = await ort.InferenceSession.create(modelBuffer, { executionProviders: ["wasm"] });
    }

    if (statusBar) statusBar.style.display = "none";
    return lamaSession;
  } catch (err) {
    if (statusBar) statusBar.style.display = "none";
    throw err;
  }
}

cleanBtn.addEventListener("click", async () => {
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

  cleanBtn.disabled = true;
  const origBtnText = cleanBtn.textContent;
  cleanBtn.textContent = "Procesando IA...";

  try {
    const session = await getLamaSession();

    const cx = Math.floor((minX + maxX) / 2);
    const cy = Math.floor((minY + maxY) / 2);
    const span = Math.max(512, (maxX - minX) + 96, (maxY - minY) + 96);
    const boxSize = Math.min(Math.max(w, h), span);

    let sx = Math.max(0, Math.min(w - boxSize, cx - Math.floor(boxSize / 2)));
    let sy = Math.max(0, Math.min(h - boxSize, cy - Math.floor(boxSize / 2)));
    const sw = Math.min(w, boxSize);
    const sh = Math.min(h, boxSize);

    const SIZE = 512;
    const tmpImg = document.createElement("canvas");
    tmpImg.width = SIZE; tmpImg.height = SIZE;
    const tImgCtx = tmpImg.getContext("2d");
    tImgCtx.drawImage(imgCanvas, sx, sy, sw, sh, 0, 0, SIZE, SIZE);

    const tmpMask = document.createElement("canvas");
    tmpMask.width = SIZE; tmpMask.height = SIZE;
    const tMaskCtx = tmpMask.getContext("2d");
    tMaskCtx.drawImage(maskCanvas, sx, sy, sw, sh, 0, 0, SIZE, SIZE);

    const pImg = tImgCtx.getImageData(0, 0, SIZE, SIZE).data;
    const pMask = tMaskCtx.getImageData(0, 0, SIZE, SIZE).data;

    let binMask = new Uint8Array(SIZE * SIZE);
    for (let i = 0; i < SIZE * SIZE; i++) {
      if (pMask[i * 4 + 3] > 10) binMask[i] = 1;
    }
    for (let d = 0; d < 3; d++) {
      const dil = new Uint8Array(binMask);
      for (let y = 1; y < SIZE - 1; y++) {
        for (let x = 1; x < SIZE - 1; x++) {
          const idx = y * SIZE + x;
          if (binMask[idx] === 1) {
            dil[idx - 1] = 1; dil[idx + 1] = 1;
            dil[idx - SIZE] = 1; dil[idx + SIZE] = 1;
          }
        }
      }
      binMask = dil;
    }

    const planeSize = SIZE * SIZE;
    const feeds = {};

    if (session.inputNames.length >= 2) {
      const imgData = new Float32Array(3 * planeSize);
      const maskFloat = new Float32Array(planeSize);
      for (let i = 0; i < planeSize; i++) {
        imgData[i] = pImg[i * 4] / 255.0;
        imgData[planeSize + i] = pImg[i * 4 + 1] / 255.0;
        imgData[planeSize * 2 + i] = pImg[i * 4 + 2] / 255.0;
        maskFloat[i] = binMask[i];
      }
      feeds[session.inputNames[0]] = new ort.Tensor("float32", imgData, [1, 3, SIZE, SIZE]);
      feeds[session.inputNames[1]] = new ort.Tensor("float32", maskFloat, [1, 1, SIZE, SIZE]);
    } else {
      const inputTensorData = new Float32Array(4 * planeSize);
      for (let i = 0; i < planeSize; i++) {
        const m = binMask[i];
        const keep = m === 1 ? 0.0 : 1.0;
        inputTensorData[i] = (pImg[i * 4] / 255.0) * keep;
        inputTensorData[planeSize + i] = (pImg[i * 4 + 1] / 255.0) * keep;
        inputTensorData[planeSize * 2 + i] = (pImg[i * 4 + 2] / 255.0) * keep;
        inputTensorData[planeSize * 3 + i] = m;
      }
      feeds[session.inputNames[0]] = new ort.Tensor("float32", inputTensorData, [1, 4, SIZE, SIZE]);
    }

    const results = await session.run(feeds);
    const outData = results[session.outputNames[0]].data;

    let maxVal = 0;
    for (let i = 0; i < 1000; i += 10) if (outData[i] > maxVal) maxVal = outData[i];
    const scale = maxVal <= 1.5 ? 255.0 : 1.0;

    const outImgData = tImgCtx.createImageData(SIZE, SIZE);
    for (let i = 0; i < planeSize; i++) {
      outImgData.data[i * 4] = Math.min(255, Math.max(0, outData[i] * scale));
      outImgData.data[i * 4 + 1] = Math.min(255, Math.max(0, outData[planeSize + i] * scale));
      outImgData.data[i * 4 + 2] = Math.min(255, Math.max(0, outData[planeSize * 2 + i] * scale));
      outImgData.data[i * 4 + 3] = binMask[i] === 1 ? 255 : 0;
    }
    tImgCtx.putImageData(outImgData, 0, 0);

    imgCtx.drawImage(tmpImg, 0, 0, SIZE, SIZE, sx, sy, sw, sh);

    maskCtx.clearRect(0, 0, w, h);
    undoStack.push(imgCtx.getImageData(0, 0, w, h));
    updateDownloadLink();
    showToast("✨ Reconstruido con IA LaMa");
  } catch (err) {
    console.error("Error LaMa:", err);
    showToast("❌ Error al ejecutar LaMa: " + err.message);
  } finally {
    cleanBtn.disabled = false;
    cleanBtn.textContent = origBtnText;
  }
});

function updateDownloadLink() {
  downloadCleanBtn.href = imgCanvas.toDataURL('image/png');
}
