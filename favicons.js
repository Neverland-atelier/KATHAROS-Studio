const favDrop = document.getElementById('fav-drop');
const favInput = document.getElementById('fav-input');
const favWorkspace = document.getElementById('fav-workspace');

const appNameInput = document.getElementById('fav-app-name');
const radiusInput = document.getElementById('fav-radius');
const radiusVal = document.getElementById('fav-radius-val');
const bgModeSelect = document.getElementById('fav-bg-mode');
const bgColorInput = document.getElementById('fav-bg-color');

const previewTabIcon = document.getElementById('preview-tab-icon');
const previewTabTitle = document.getElementById('preview-tab-title');
const sizesPreview = document.getElementById('fav-sizes-preview');
const htmlSnippetEl = document.getElementById('fav-html-snippet');

const copyTagsBtn = document.getElementById('copy-html-tags-btn');
const newFavBtn = document.getElementById('fav-new-btn');
const downloadZipBtn = document.getElementById('download-fav-zip-btn');
const toastEl = document.getElementById('toast');

let logoImg = null;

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
  window.toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2500);
}

appNameInput.addEventListener('input', () => {
  previewTabTitle.textContent = appNameInput.value.trim() || 'Mi Proyecto Web';
});

radiusInput.addEventListener('input', () => {
  radiusVal.textContent = radiusInput.value;
  if (logoImg) updatePreviews();
});

bgModeSelect.addEventListener('change', () => {
  bgColorInput.style.display = bgModeSelect.value === 'solid' ? 'block' : 'none';
  if (logoImg) updatePreviews();
});

bgColorInput.addEventListener('input', () => {
  if (logoImg) updatePreviews();
});

favDrop.addEventListener('click', () => favInput.click());
newFavBtn.addEventListener('click', () => {
  favWorkspace.style.display = 'none';
  favDrop.style.display = 'block';
  favInput.value = '';
});

favDrop.addEventListener('dragover', (e) => { e.preventDefault(); favDrop.classList.add('dragover'); });
favDrop.addEventListener('dragleave', () => favDrop.classList.remove('dragover'));
favDrop.addEventListener('drop', (e) => {
  e.preventDefault();
  favDrop.classList.remove('dragover');
  if (e.dataTransfer.files[0]) loadLogoFile(e.dataTransfer.files[0]);
});

favInput.addEventListener('change', (e) => {
  if (e.target.files[0]) loadLogoFile(e.target.files[0]);
});

window.addEventListener('paste', (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  for (let item of items) {
    if (item.type.startsWith('image/')) {
      const f = item.getAsFile();
      if (f) loadLogoFile(f);
      break;
    }
  }
});

function loadLogoFile(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    logoImg = img;
    favDrop.style.display = 'none';
    favWorkspace.style.display = 'block';
    updatePreviews();
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

function renderIconCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const rPct = parseInt(radiusInput.value) / 100;
  const radius = size * rPct;

  ctx.beginPath();
  ctx.roundRect(0, 0, size, size, radius);
  ctx.clip();

  if (bgModeSelect.value === 'solid') {
    ctx.fillStyle = bgColorInput.value;
    ctx.fillRect(0, 0, size, size);
  }

  const scale = Math.max(size / logoImg.width, size / logoImg.height);
  const w = logoImg.width * scale;
  const h = logoImg.height * scale;
  ctx.drawImage(logoImg, (size - w) / 2, (size - h) / 2, w, h);

  return canvas;
}

function updatePreviews() {
  const c32 = renderIconCanvas(32);
  previewTabIcon.src = c32.toDataURL('image/png');
  previewTabTitle.textContent = appNameInput.value.trim() || 'Mi Proyecto Web';

  const specs = [
    { size: 16, label: '16×16' },
    { size: 32, label: '32×32' },
    { size: 180, label: 'Apple 180' },
    { size: 192, label: 'PWA 192' }
  ];

  sizesPreview.innerHTML = '';
  specs.forEach(s => {
    const c = renderIconCanvas(s.size);
    const displaySize = Math.min(48, Math.max(20, s.size / 3.5));
    const box = document.createElement('div');
    box.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:4px;';
    box.innerHTML = `
      <img src="${c.toDataURL('image/png')}" style="width:${displaySize}px;height:${displaySize}px;border-radius:4px;">
      <span style="font-size:10px;opacity:0.7;">${s.label}</span>
    `;
    sizesPreview.appendChild(box);
  });

  htmlSnippetEl.textContent = `<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">`;
}

copyTagsBtn.addEventListener('click', () => {
  navigator.clipboard.writeText(htmlSnippetEl.textContent);
  showToast('Etiquetas HTML copiadas');
});

downloadZipBtn.addEventListener('click', async () => {
  if (!logoImg || typeof JSZip === 'undefined') return;

  const zip = new JSZip();
  const filesToGen = [
    { name: 'favicon-16x16.png', size: 16 },
    { name: 'favicon-32x32.png', size: 32 },
    { name: 'apple-touch-icon.png', size: 180 },
    { name: 'android-chrome-192x192.png', size: 192 },
    { name: 'android-chrome-512x512.png', size: 512 }
  ];

  for (const item of filesToGen) {
    const canvas = renderIconCanvas(item.size);
    const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
    zip.file(item.name, blob);
  }

  const appName = appNameInput.value.trim() || 'Mi Proyecto Web';
  const manifest = {
    name: appName,
    short_name: appName,
    icons: [
      { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' }
    ],
    theme_color: bgModeSelect.value === 'solid' ? bgColorInput.value : '#0f172a',
    background_color: bgModeSelect.value === 'solid' ? bgColorInput.value : '#0f172a',
    display: 'standalone'
  };

  zip.file('site.webmanifest', JSON.stringify(manifest, null, 2));

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(zipBlob);
  a.download = 'katharos_favicons_pack.zip';
  a.click();
  showToast('Pack de Favicons descargado (.ZIP)');
});
