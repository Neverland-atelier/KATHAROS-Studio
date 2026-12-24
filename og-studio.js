document.addEventListener('DOMContentLoaded', () => {
  const badgeInput = document.getElementById('og-badge');
  const domainInput = document.getElementById('og-domain');
  const titleInput = document.getElementById('og-title');
  const descInput = document.getElementById('og-desc');
  const presetSelect = document.getElementById('og-preset');
  const accentInput = document.getElementById('og-accent');
  const bgInput = document.getElementById('og-bg');
  const imgInput = document.getElementById('og-img-input');
  const clearImgBtn = document.getElementById('og-clear-img');
  const canvas = document.getElementById('og-canvas');
  const ctx = canvas.getContext('2d');
  const metaCodeEl = document.getElementById('og-meta-code');
  const copyMetaBtn = document.getElementById('og-copy-meta');
  const dlBtns = document.querySelectorAll('.og-dl-btn');
  const toastEl = document.getElementById('toast');

  let sideImg = null;
  let secondaryColor = '#7e00bf';

  const presets = {
    neon: { bg: '#090b10', accent: '#e11900', sec: '#7e00bf' },
    cyan: { bg: '#090b10', accent: '#0ea5e9', sec: '#f59e0b' },
    emerald: { bg: '#07110e', accent: '#10b981', sec: '#059669' },
    minimal: { bg: '#0b0d12', accent: '#f8fafc', sec: '#64748b' }
  };

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 2500);
  }

  function wrapText(context, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = text.split(' ');
    let line = '';
    let lines = 0;
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      if (context.measureText(testLine).width > maxWidth && n > 0) {
        context.fillText(line.trim(), x, y);
        line = words[n] + ' ';
        y += lineHeight;
        lines++;
        if (lines >= maxLines - 1) break;
      } else {
        line = testLine;
      }
    }
    context.fillText(line.trim(), x, y);
  }

  function updateMetaSnippet() {
    const title = (titleInput.value.trim() || 'Mi Sitio Web').replace(/"/g, '&quot;');
    const desc = (descInput.value.trim() || 'Descripción de mi sitio').replace(/"/g, '&quot;');
    metaCodeEl.textContent = `<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="https://${domainInput.value.trim() || 'tudominio.com'}/og-cover.webp">
<meta name="twitter:card" content="summary_large_image">`;
  }

  function renderOG() {
    const W = 1200, H = 630;
    const bg = bgInput.value;
    const accent = accentInput.value;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Resplandor radial estático suave
    const g1 = ctx.createRadialGradient(220, 120, 20, 220, 120, 560);
    g1.addColorStop(0, accent + '38');
    g1.addColorStop(1, 'transparent');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(1020, 520, 20, 1020, 520, 520);
    g2.addColorStop(0, secondaryColor + '33');
    g2.addColorStop(1, 'transparent');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // Marco interior sutil
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(36, 36, W - 72, H - 72, 24);
    ctx.stroke();

    const textMaxW = sideImg ? 600 : 1040;
    const startX = 84;

    // Badge superior
    const badgeText = badgeInput.value.trim().toUpperCase();
    if (badgeText) {
      ctx.font = '700 20px system-ui, -apple-system, sans-serif';
      const bw = ctx.measureText(badgeText).width + 36;
      ctx.fillStyle = accent + '26';
      ctx.beginPath();
      ctx.roundRect(startX, 88, bw, 42, 21);
      ctx.fill();
      ctx.strokeStyle = accent + '88';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.fillText(badgeText, startX + 18, 116);
    }

    // Título principal
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 64px system-ui, -apple-system, sans-serif';
    wrapText(ctx, titleInput.value.trim() || 'Título del Proyecto', startX, 215, textMaxW, 76, 3);

    // Descripción
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '400 28px system-ui, -apple-system, sans-serif';
    wrapText(ctx, descInput.value.trim() || '', startX, 435, textMaxW, 38, 2);

    // Dominio inferior
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(startX + 8, 542, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(domainInput.value.trim() || 'katharos.studio', startX + 26, 550);

    // Imagen lateral opcional
    if (sideImg) {
      const boxX = 720, boxY = 110, boxW = 400, boxH = 410;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 20);
      ctx.clip();
      const ir = sideImg.width / sideImg.height;
      const br = boxW / boxH;
      let dw, dh;
      if (ir > br) { dh = boxH; dw = boxH * ir; }
      else { dw = boxW; dh = boxW / ir; }
      ctx.drawImage(sideImg, boxX + (boxW - dw) / 2, boxY + (boxH - dh) / 2, dw, dh);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 20);
      ctx.stroke();
    }

    updateMetaSnippet();
  }

  presetSelect.addEventListener('change', () => {
    const p = presets[presetSelect.value];
    if (!p) return;
    bgInput.value = p.bg;
    accentInput.value = p.accent;
    secondaryColor = p.sec;
    renderOG();
  });

  [badgeInput, domainInput, titleInput, descInput, accentInput, bgInput].forEach(el => {
    el.addEventListener('input', renderOG);
  });

  imgInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => { sideImg = img; clearImgBtn.style.display = 'inline-flex'; renderOG(); };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  clearImgBtn.addEventListener('click', () => {
    sideImg = null; imgInput.value = ''; clearImgBtn.style.display = 'none'; renderOG();
  });

  dlBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const fmt = btn.dataset.format;
      const mime = fmt === 'webp' ? 'image/webp' : 'image/png';
      const link = document.createElement('a');
      link.download = `katharos-og-cover.${fmt}`;
      link.href = canvas.toDataURL(mime, 0.94);
      link.click();
      showToast(`Tarjeta OG descargada en ${fmt.toUpperCase()}`);
    });
  });

  copyMetaBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(metaCodeEl.textContent);
      showToast('Metaetiquetas copiadas');
    } catch { showToast('No se pudo copiar'); }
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

  renderOG();
});
