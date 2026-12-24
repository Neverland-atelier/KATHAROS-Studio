document.addEventListener('DOMContentLoaded', () => {
  const dropZone = document.getElementById('crop-drop');
  const fileInput = document.getElementById('crop-input');
  const workspace = document.getElementById('crop-workspace');
  const canvas = document.getElementById('crop-canvas');
  const ctx = canvas.getContext('2d');
  const dimLabel = document.getElementById('crop-dim-label');

  const ratioBtns = document.querySelectorAll('.ratio-btn');
  const fitBtns = document.querySelectorAll('.fit-btn');
  const bgModeBtns = document.querySelectorAll('.bgmode-btn');
  const bgColorInput = document.getElementById('crop-bg-color');
  const padInput = document.getElementById('crop-padding');
  const padVal = document.getElementById('crop-pad-val');
  const newBtn = document.getElementById('crop-new-btn');
  const dlBtns = document.querySelectorAll('.crop-dl-btn');
  const toastEl = document.getElementById('toast');

  let sourceImg = null;
  let autoColor = '#090b10';
  let targetW = 1080;
  let targetH = 1080;
  let fitMode = 'contain';
  let bgMode = 'auto';

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 2500);
  }

  function extractDominantColor(img) {
    const c = document.createElement('canvas');
    c.width = 16; c.height = 16;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0, 16, 16);
    const data = x.getImageData(0, 0, 16, 16).data;
    let r = 0, g = 0, b = 0, count = 0;
    for (let i = 0; i < data.length; i += 4) {
      r += data[i]; g += data[i + 1]; b += data[i + 2]; count++;
    }
    const toHex = (n) => Math.round(n / count).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  function renderCanvas() {
    if (!sourceImg) return;
    canvas.width = targetW;
    canvas.height = targetH;
    dimLabel.textContent = `${targetW} × ${targetH} px`;

    ctx.fillStyle = bgMode === 'auto' ? autoColor : bgColorInput.value;
    ctx.fillRect(0, 0, targetW, targetH);

    const padRatio = (parseInt(padInput.value, 10) || 0) / 100;
    const availW = targetW * (1 - padRatio * 2);
    const availH = targetH * (1 - padRatio * 2);

    const imgRatio = sourceImg.width / sourceImg.height;
    const boxRatio = availW / availH;

    let drawW, drawH;
    if (fitMode === 'contain') {
      if (imgRatio > boxRatio) { drawW = availW; drawH = availW / imgRatio; }
      else { drawH = availH; drawW = availH * imgRatio; }
    } else {
      if (imgRatio > boxRatio) { drawH = availH; drawW = availH * imgRatio; }
      else { drawW = availW; drawH = availW / imgRatio; }
    }

    const dx = (targetW - drawW) / 2;
    const dy = (targetH - drawH) / 2;
    ctx.drawImage(sourceImg, dx, dy, drawW, drawH);
  }

  function loadImageFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        sourceImg = img;
        autoColor = extractDominantColor(img);
        bgColorInput.value = autoColor;
        dropZone.style.display = 'none';
        workspace.style.display = 'block';
        renderCanvas();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  dropZone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', (e) => loadImageFile(e.target.files[0]));
  dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault(); dropZone.classList.remove('dragover');
    loadImageFile(e.dataTransfer.files[0]);
  });
  window.addEventListener('paste', (e) => {
    const item = Array.from(e.clipboardData?.items || []).find(i => i.type.startsWith('image/'));
    if (item) loadImageFile(item.getAsFile());
  });

  ratioBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      ratioBtns.forEach(b => { b.classList.remove('active', 'btn-primary'); b.classList.add('btn-secondary'); });
      btn.classList.add('active', 'btn-primary'); btn.classList.remove('btn-secondary');
      targetW = parseInt(btn.dataset.w, 10);
      targetH = parseInt(btn.dataset.h, 10);
      renderCanvas();
    });
  });

  fitBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      fitBtns.forEach(b => { b.classList.remove('active', 'btn-primary'); b.classList.add('btn-secondary'); });
      btn.classList.add('active', 'btn-primary'); btn.classList.remove('btn-secondary');
      fitMode = btn.dataset.fit;
      renderCanvas();
    });
  });

  bgModeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      bgModeBtns.forEach(b => { b.classList.remove('active', 'btn-primary'); b.classList.add('btn-secondary'); });
      btn.classList.add('active', 'btn-primary'); btn.classList.remove('btn-secondary');
      bgMode = btn.dataset.bg;
      renderCanvas();
    });
  });

  bgColorInput.addEventListener('input', () => { bgMode = 'solid'; renderCanvas(); });
  padInput.addEventListener('input', () => { padVal.textContent = padInput.value; renderCanvas(); });
  newBtn.addEventListener('click', () => { workspace.style.display = 'none'; dropZone.style.display = 'flex'; fileInput.value = ''; });

  dlBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const fmt = btn.dataset.format;
      const mime = fmt === 'webp' ? 'image/webp' : fmt === 'jpeg' ? 'image/jpeg' : 'image/png';
      const ext = fmt === 'jpeg' ? 'jpg' : fmt;
      const link = document.createElement('a');
      link.download = `katharos-${targetW}x${targetH}.${ext}`;
      link.href = canvas.toDataURL(mime, 0.94);
      link.click();
      showToast(`Imagen descargada en ${ext.toUpperCase()}`);
    });
  });

  function updateFavicon(theme) {
    const fav = document.getElementById('dynamic-favicon');
    if (!fav) return;
    const c1 = theme === 'studio' ? '#0ea5e9' : '#e11900';
    const c2 = theme === 'studio' ? '#f59e0b' : '#7e00bf';
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 32, 32);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    x.fillStyle = g;
    x.beginPath(); x.roundRect(0, 0, 32, 32, 8); x.fill();
    x.strokeStyle = '#ffffff'; x.lineWidth = 2.2; x.lineCap = 'round';
    x.beginPath();
    x.moveTo(7, 11); x.lineTo(7, 7); x.lineTo(11, 7);
    x.moveTo(21, 7); x.lineTo(25, 7); x.lineTo(25, 11);
    x.moveTo(25, 21); x.lineTo(25, 25); x.lineTo(21, 25);
    x.moveTo(11, 25); x.lineTo(7, 25); x.lineTo(7, 21);
    x.stroke();
    x.fillStyle = '#ffffff';
    x.beginPath();
    x.moveTo(16, 9.5); x.lineTo(17.8, 14.2); x.lineTo(22.5, 16);
    x.lineTo(17.8, 17.8); x.lineTo(16, 22.5); x.lineTo(14.2, 17.8);
    x.lineTo(9.5, 16); x.lineTo(14.2, 14.2); x.closePath(); x.fill();
    fav.href = c.toDataURL('image/png');
  }

  const themeToggle = document.getElementById('theme-toggle');
  const themeLabel = document.getElementById('theme-label');
  const savedTheme = localStorage.getItem('katharos-theme') || 'neon';
  updateFavicon(savedTheme);
  if (savedTheme === 'studio') {
    document.body.classList.add('theme-studio');
    if (themeLabel) themeLabel.textContent = 'Studio Cyan';
  }
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const isStudio = document.body.classList.toggle('theme-studio');
      const next = isStudio ? 'studio' : 'neon';
      localStorage.setItem('katharos-theme', next);
      updateFavicon(next);
      if (themeLabel) themeLabel.textContent = isStudio ? 'Studio Cyan' : 'Neon / Chic';
    });
  }
});
