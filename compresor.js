function makeThumb(img) {
  const c = document.createElement("canvas");
  c.width = 96; c.height = 96;
  const ctx = c.getContext("2d");
  const ratio = Math.max(96 / img.width, 96 / img.height);
  const w = img.width * ratio, h = img.height * ratio;
  ctx.drawImage(img, (96 - w) / 2, (96 - h) / 2, w, h);
  return c.toDataURL("image/jpeg", 0.7);
}

const compDrop = document.getElementById('comp-drop');
const compInput = document.getElementById('comp-input');
const qualityInput = document.getElementById('comp-quality');
const qualityVal = document.getElementById('comp-quality-val');
const resizePreset = document.getElementById('resize-preset');
const customWidthGroup = document.getElementById('custom-width-group');
const customWidthInput = document.getElementById('custom-width');
const compFormat = document.getElementById('comp-format');

const resultsArea = document.getElementById('comp-results-area');
const compList = document.getElementById('comp-list');
const totalSavedBadge = document.getElementById('total-saved-badge');
const addMoreBtn = document.getElementById('add-more-btn');
const clearListBtn = document.getElementById('clear-list-btn');
const downloadAllBtn = document.getElementById('download-all-btn');
const toastEl = document.getElementById('toast');

let loadedItems = [];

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

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

qualityInput.addEventListener('input', () => {
  qualityVal.textContent = qualityInput.value;
  reprocessAll();
});

resizePreset.addEventListener('change', () => {
  customWidthGroup.style.display = resizePreset.value === 'custom' ? 'flex' : 'none';
  reprocessAll();
});

customWidthInput.addEventListener('input', reprocessAll);
compFormat.addEventListener('change', reprocessAll);

compDrop.addEventListener('click', () => compInput.click());
addMoreBtn.addEventListener('click', () => compInput.click());

compDrop.addEventListener('dragover', (e) => { e.preventDefault(); compDrop.classList.add('dragover'); });
compDrop.addEventListener('dragleave', () => compDrop.classList.remove('dragover'));
compDrop.addEventListener('drop', (e) => {
  e.preventDefault();
  compDrop.classList.remove('dragover');
  if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
});

compInput.addEventListener('change', (e) => {
  if (e.target.files.length) handleFiles(e.target.files);
  compInput.value = '';
});

window.addEventListener('paste', (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  const files = [];
  for (let item of items) {
    if (item.type.startsWith('image/')) {
      const f = item.getAsFile();
      if (f) files.push(f);
    }
  }
  if (files.length) handleFiles(files);
});

clearListBtn.addEventListener('click', () => {
  loadedItems = [];
  compList.innerHTML = '';
  resultsArea.style.display = 'none';
  compDrop.style.display = 'block';
  showToast('Lista limpia');
});

downloadAllBtn.addEventListener('click', () => {
  if (!loadedItems.length) return;
  loadedItems.forEach((item, idx) => {
    if (!item.outputUrl) return;
    setTimeout(() => {
      const a = document.createElement('a');
      a.href = item.outputUrl;
      a.download = item.outputName;
      a.click();
    }, idx * 180);
  });
  showToast(`Descargando ${loadedItems.length} imagen(es)...`);
});

function handleFiles(fileList) {
  const validFiles = Array.from(fileList).filter(f => f.type.startsWith('image/'));
  if (!validFiles.length) return;

  compDrop.style.display = 'none';
  resultsArea.style.display = 'block';

  validFiles.forEach(file => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const item = {
        id: Math.random().toString(36).slice(2),
        file,
        img,
        origSize: file.size,
        origW: img.width,
        origH: img.height,
        outputUrl: null,
        thumbUrl: makeThumb(img),
        outputSize: 0,
        outputW: img.width,
        outputH: img.height,
        outputName: ''
      };
      loadedItems.push(item);
      compressSingle(item).then(() => renderList());
    };
    img.src = url;
  });
}

function getTargetDimensions(origW, origH) {
  const preset = resizePreset.value;
  if (preset === 'original') return { w: origW, h: origH };

  const maxDim = preset === 'custom'
    ? Math.max(50, parseInt(customWidthInput.value) || origW)
    : parseInt(preset);

  if (origW <= maxDim && origH <= maxDim && preset !== 'custom') {
    return { w: origW, h: origH };
  }

  if (preset === 'custom') {
    if (origW <= maxDim) return { w: origW, h: origH };
    const ratio = maxDim / origW;
    return { w: maxDim, h: Math.round(origH * ratio) };
  }

  const ratio = Math.min(maxDim / origW, maxDim / origH);
  return { w: Math.round(origW * ratio), h: Math.round(origH * ratio) };
}

function compressSingle(item) {
  return new Promise((resolve) => {
    const { w, h } = getTargetDimensions(item.origW, item.origH);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(item.img, 0, 0, w, h);

    let mime = compFormat.value === 'same' ? item.file.type : compFormat.value;
    if (!['image/webp', 'image/jpeg', 'image/png'].includes(mime)) mime = 'image/webp';

    const quality = parseInt(qualityInput.value) / 100;
    const ext = mime === 'image/webp' ? 'webp' : (mime === 'image/png' ? 'png' : 'jpg');
    const baseName = item.file.name.replace(/\.[^/.]+$/, '');

    canvas.toBlob((blob) => {
      if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
      item.outputUrl = URL.createObjectURL(blob);
      item.outputSize = blob.size;
      item.outputW = w;
      item.outputH = h;
      item.outputName = `${baseName}_katharos.${ext}`;
      resolve();
    }, mime, quality);
  });
}

async function reprocessAll() {
  if (!loadedItems.length) return;
  await Promise.all(loadedItems.map(item => compressSingle(item)));
  renderList();
}

function renderList() {
  let totalOrig = 0;
  let totalNew = 0;

  compList.innerHTML = '';

  loadedItems.forEach(item => {
    totalOrig += item.origSize;
    totalNew += item.outputSize;

    const savedBytes = item.origSize - item.outputSize;
    const savedPct = item.origSize > 0 ? Math.round((savedBytes / item.origSize) * 100) : 0;
    const isSmaller = savedBytes > 0;
    const badgeBg = isSmaller ? 'rgba(16, 185, 129, 0.18)' : 'rgba(245, 158, 11, 0.18)';
    const badgeColor = isSmaller ? '#10b981' : '#f59e0b';
    const badgeLabel = isSmaller ? `-${savedPct}%` : `+${Math.abs(savedPct)}%`;

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 16px;border-radius:14px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);flex-wrap:wrap;';

    row.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;min-width:200px;flex:1;">
        <img src="${item.thumbUrl || item.outputUrl}" style="width:52px;height:52px;object-fit:cover;border-radius:10px;border:1px solid rgba(255,255,255,0.12);">
        <div style="overflow:hidden;">
          <div style="font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:240px;">${item.outputName}</div>
          <div style="font-size:12px;opacity:0.7;margin-top:2px;">${item.origW}x${item.origH} -> <strong>${item.outputW}x${item.outputH} px</strong></div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
        <div style="font-size:13px;">
          <span style="opacity:0.6;text-decoration:line-through;">${formatBytes(item.origSize)}</span>
          <strong style="margin-left:6px;font-size:14px;">${formatBytes(item.outputSize)}</strong>
        </div>
        <span style="padding:4px 9px;border-radius:8px;font-size:12px;font-weight:700;background:${badgeBg};color:${badgeColor};">${badgeLabel}</span>
        <a href="${item.outputUrl}" download="${item.outputName}" class="btn btn-primary" style="padding:7px 14px;font-size:13px;">Descargar</a>
      </div>
    `;
    compList.appendChild(row);
  });

  const totalDiff = totalOrig - totalNew;
  const totalPct = totalOrig > 0 ? Math.max(0, Math.round((totalDiff / totalOrig) * 100)) : 0;
  totalSavedBadge.textContent = `${formatBytes(Math.max(0, totalDiff))} (${totalPct}% menos)`;
}
