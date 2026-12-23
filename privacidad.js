function makeThumb(img) {
  const c = document.createElement("canvas");
  c.width = 96; c.height = 96;
  const ctx = c.getContext("2d");
  const ratio = Math.max(96 / img.width, 96 / img.height);
  const w = img.width * ratio, h = img.height * ratio;
  ctx.drawImage(img, (96 - w) / 2, (96 - h) / 2, w, h);
  return c.toDataURL("image/jpeg", 0.7);
}

const exifDrop = document.getElementById('exif-drop');
const exifInput = document.getElementById('exif-input');
const resultsArea = document.getElementById('exif-results-area');
const exifList = document.getElementById('exif-list');
const summaryBadge = document.getElementById('privacy-summary-badge');

const addMoreBtn = document.getElementById('exif-add-more-btn');
const clearBtn = document.getElementById('exif-clear-btn');
const downloadAllBtn = document.getElementById('exif-download-all-btn');
const toastEl = document.getElementById('toast');

let sanitizedItems = [];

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

exifDrop.addEventListener('click', () => exifInput.click());
addMoreBtn.addEventListener('click', () => exifInput.click());

exifDrop.addEventListener('dragover', (e) => { e.preventDefault(); exifDrop.classList.add('dragover'); });
exifDrop.addEventListener('dragleave', () => exifDrop.classList.remove('dragover'));
exifDrop.addEventListener('drop', (e) => {
  e.preventDefault();
  exifDrop.classList.remove('dragover');
  if (e.dataTransfer.files.length) processFiles(e.dataTransfer.files);
});

exifInput.addEventListener('change', (e) => {
  if (e.target.files.length) processFiles(e.target.files);
  exifInput.value = '';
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
  if (files.length) processFiles(files);
});

clearBtn.addEventListener('click', () => {
  sanitizedItems.forEach(i => URL.revokeObjectURL(i.cleanUrl));
  sanitizedItems = [];
  exifList.innerHTML = '';
  resultsArea.style.display = 'none';
  exifDrop.style.display = 'block';
  showToast('Lista limpia');
});

downloadAllBtn.addEventListener('click', () => {
  if (!sanitizedItems.length) return;
  sanitizedItems.forEach((item, idx) => {
    setTimeout(() => {
      const a = document.createElement('a');
      a.href = item.cleanUrl;
      a.download = item.cleanName;
      a.click();
    }, idx * 180);
  });
  showToast(`Descargando ${sanitizedItems.length} imagen(es) sin metadatos...`);
});

// Escaneo binario ligero de cabeceras EXIF, XMP, ICC y GPS
async function scanMetadata(file) {
  const buffer = await file.slice(0, 131072).arrayBuffer(); // Primeros 128 KB
  const bytes = new Uint8Array(buffer);
  let ascii = '';
  for (let i = 0; i < bytes.length; i++) {
    const c = bytes[i];
    ascii += (c >= 32 && c <= 126) ? String.fromCharCode(c) : ' ';
  }

  const findings = [];
  if (ascii.includes('Exif')) findings.push('Bloque EXIF');
  if (ascii.includes('GPS') || ascii.includes('WGS-84')) findings.push('Coordenadas GPS');
  if (ascii.includes('http://adobe.com') || ascii.includes('xmp')) findings.push('Historial XMP/Edición');
  if (ascii.includes('Apple') || ascii.includes('Samsung') || ascii.includes('Canon') || ascii.includes('Nikon') || ascii.includes('Sony') || ascii.includes('Xiaomi') || ascii.includes('Motorola')) {
    findings.push('Marca/Dispositivo');
  }
  if (ascii.includes('Photoshop') || ascii.includes('GIMP') || ascii.includes('Lightroom')) {
    findings.push('Software de Edición');
  }
  if (ascii.includes('ICC_PROFILE')) findings.push('Perfil ICC');

  return findings;
}

async function processFiles(fileList) {
  const validFiles = Array.from(fileList).filter(f => f.type.startsWith('image/'));
  if (!validFiles.length) return;

  exifDrop.style.display = 'none';
  resultsArea.style.display = 'block';

  for (const file of validFiles) {
    const findings = await scanMetadata(file);
    const url = URL.createObjectURL(file);

    await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        // Re-dibujar en Canvas elimina el 100% de metadatos binarios (EXIF, GPS, XMP)
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const ext = outMime === 'image/png' ? 'png' : 'jpg';
        const baseName = file.name.replace(/\.[^/.]+$/, '');

        canvas.toBlob((blob) => {
          const cleanUrl = URL.createObjectURL(blob);
          sanitizedItems.push({
            origName: file.name,
            cleanName: `${baseName}_sin_exif.${ext}`,
            cleanUrl,
            thumbUrl: makeThumb(img),
            findings,
            dims: `${img.width}×${img.height}`
          });
          URL.revokeObjectURL(url);
          resolve();
        }, outMime, 0.96);
      };
      img.src = url;
    });
  }

  renderExifList();
}

function renderExifList() {
  exifList.innerHTML = '';

  sanitizedItems.forEach(item => {
    const hasRisks = item.findings.length > 0;
    const tagsHtml = hasRisks
      ? item.findings.map(f => `<span style="padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700;background:rgba(239,68,68,0.18);color:#fca5a5;">Eliminado: ${f}</span>`).join(' ')
      : `<span style="padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700;background:rgba(16,185,129,0.18);color:#6ee7b7;">Sin rastros sensibles detectados</span>`;

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 16px;border-radius:14px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);flex-wrap:wrap;';

    row.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;min-width:220px;flex:1;">
        <img src="${item.thumbUrl || item.cleanUrl}" style="width:52px;height:52px;object-fit:cover;border-radius:10px;border:1px solid rgba(255,255,255,0.12);">
        <div>
          <div style="font-weight:600;font-size:14px;">${item.cleanName} <span style="opacity:0.6;font-weight:400;font-size:12px;">(${item.dims})</span></div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">${tagsHtml}</div>
        </div>
      </div>
      <a href="${item.cleanUrl}" download="${item.cleanName}" class="btn btn-primary" style="padding:8px 14px;font-size:13px;">Descargar limpia</a>
    `;

    exifList.appendChild(row);
  });

  summaryBadge.textContent = `${sanitizedItems.length} imagen(es) 100% libres de metadatos`;
}
