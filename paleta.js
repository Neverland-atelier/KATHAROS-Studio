const paletteDrop = document.getElementById('palette-drop');
const paletteInput = document.getElementById('palette-input');
const paletteWorkspace = document.getElementById('palette-workspace');
const previewImg = document.getElementById('palette-preview-img');
const paletteStrip = document.getElementById('palette-strip');
const swatchesGrid = document.getElementById('swatches-grid');

const colorCountInput = document.getElementById('color-count');
const colorCountVal = document.getElementById('color-count-val');
const copyFormatSelect = document.getElementById('copy-format');
const copyCssBtn = document.getElementById('copy-css-btn');
const newImgBtn = document.getElementById('new-palette-img-btn');
const toastEl = document.getElementById('toast');

let currentImg = null;
let extractedPalette = [];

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

colorCountInput.addEventListener('input', () => {
  colorCountVal.textContent = colorCountInput.value;
  if (currentImg) processPalette(currentImg);
});

copyFormatSelect.addEventListener('change', () => {
  if (extractedPalette.length) renderPalette();
});

paletteDrop.addEventListener('click', () => paletteInput.click());
newImgBtn.addEventListener('click', () => {
  paletteWorkspace.style.display = 'none';
  paletteDrop.style.display = 'block';
  paletteInput.value = '';
});

paletteDrop.addEventListener('dragover', (e) => { e.preventDefault(); paletteDrop.classList.add('dragover'); });
paletteDrop.addEventListener('dragleave', () => paletteDrop.classList.remove('dragover'));
paletteDrop.addEventListener('drop', (e) => {
  e.preventDefault();
  paletteDrop.classList.remove('dragover');
  if (e.dataTransfer.files[0]) loadPaletteFile(e.dataTransfer.files[0]);
});

paletteInput.addEventListener('change', (e) => {
  if (e.target.files[0]) loadPaletteFile(e.target.files[0]);
});

window.addEventListener('paste', (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  for (let item of items) {
    if (item.type.startsWith('image/')) {
      const f = item.getAsFile();
      if (f) loadPaletteFile(f);
      break;
    }
  }
});

copyCssBtn.addEventListener('click', () => {
  if (!extractedPalette.length) {
    showToast('Sube una imagen primero');
    return;
  }
  const cssVars = extractedPalette
    .map((c, idx) => `  --katharos-color-${idx + 1}: ${c.hex};`)
    .join('\n');
  const block = `:root {\n${cssVars}\n}`;
  navigator.clipboard.writeText(block);
  showToast('Variables CSS :root copiadas');
});

function loadPaletteFile(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    currentImg = img;
    previewImg.src = url;
    paletteDrop.style.display = 'none';
    paletteWorkspace.style.display = 'block';
    processPalette(img);
  };
  img.src = url;
}

function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

function processPalette(img) {
  const k = parseInt(colorCountInput.value);
  const canvas = document.createElement('canvas');
  const size = 96;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;

  const pixels = [];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    pixels.push([data[i], data[i + 1], data[i + 2]]);
  }

  // Inicializar centroides espaciados
  let centroids = [];
  const step = Math.max(1, Math.floor(pixels.length / k));
  for (let i = 0; i < k; i++) {
    centroids.push([...(pixels[i * step] || [128, 128, 128])]);
  }

  let counts = new Array(k).fill(0);

  // 8 iteraciones rápidas de K-Means
  for (let iter = 0; iter < 8; iter++) {
    const sums = Array.from({ length: k }, () => [0, 0, 0]);
    counts.fill(0);

    for (let p of pixels) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let c = 0; c < k; c++) {
        const dr = p[0] - centroids[c][0];
        const dg = p[1] - centroids[c][1];
        const db = p[2] - centroids[c][2];
        const dist = dr * dr + dg * dg + db * db;
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = c;
        }
      }
      sums[bestIdx][0] += p[0];
      sums[bestIdx][1] += p[1];
      sums[bestIdx][2] += p[2];
      counts[bestIdx]++;
    }

    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        centroids[c] = [
          sums[c][0] / counts[c],
          sums[c][1] / counts[c],
          sums[c][2] / counts[c]
        ];
      }
    }
  }

  const totalPixels = pixels.length || 1;
  extractedPalette = centroids
    .map((rgb, idx) => {
      const r = Math.round(rgb[0]);
      const g = Math.round(rgb[1]);
      const b = Math.round(rgb[2]);
      return {
        r, g, b,
        hex: rgbToHex(r, g, b),
        rgbStr: `rgb(${r}, ${g}, ${b})`,
        hslStr: rgbToHsl(r, g, b),
        pct: Math.max(1, Math.round((counts[idx] / totalPixels) * 100))
      };
    })
    .sort((a, b) => b.pct - a.pct);

  renderPalette();
}

swatchesGrid.addEventListener("click", (e) => {
  const card = e.target.closest("[data-copy-code]");
  if (!card) return;
  const code = card.getAttribute("data-copy-code");
  navigator.clipboard.writeText(code);
  showToast("Copiado: " + code);
});

function renderPalette() {
  const mode = copyFormatSelect.value;
  swatchesGrid.innerHTML = '';
  paletteStrip.innerHTML = '';

  extractedPalette.forEach(item => {
    const seg = document.createElement('div');
    seg.style.cssText = `flex: ${item.pct}; background: ${item.hex}; height: 100%;`;
    paletteStrip.appendChild(seg);

    const codeText = mode === 'rgb' ? item.rgbStr : (mode === 'hsl' ? item.hslStr : item.hex);

    const card = document.createElement('button');
    card.type = 'button';
    card.style.cssText = 'display:flex;flex-direction:column;text-align:left;padding:0;border-radius:14px;overflow:hidden;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.03);cursor:pointer;color:inherit;transition:transform 0.2s ease;';
    card.onmouseenter = () => card.style.transform = 'translateY(-3px)';
    card.onmouseleave = () => card.style.transform = 'translateY(0)';

    card.innerHTML = `
      <div style="height: 68px; width: 100%; background: ${item.hex};"></div>
      <div style="padding: 10px 12px;">
        <div style="font-weight: 700; font-size: 13px; letter-spacing: 0.3px;">${codeText}</div>
        <div style="font-size: 11px; opacity: 0.65; margin-top: 2px;">${item.pct}% de presencia • Copiar</div>
      </div>
    `;

    card.addEventListener('click', () => {
      navigator.clipboard.writeText(codeText);
      showToast(`Copiado: ${codeText}`);
    });

    swatchesGrid.appendChild(card);
  });
}

// ==========================================
// CUENTAGOTAS INTERACTIVO SOBRE LA IMAGEN
// ==========================================
const inspectWrap = document.getElementById('img-inspect-wrap');
const hoverLoupe = document.getElementById('hover-color-loupe');
const loupeSwatch = document.getElementById('loupe-swatch');
const loupeCode = document.getElementById('loupe-code');

const sampleCanvas = document.createElement('canvas');
const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });

function getPixelUnderCursor(e) {
  if (!currentImg) return null;
  const rect = previewImg.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;

  // Calcular área real ocupada por la imagen dentro de object-fit: contain
  const imgRatio = currentImg.width / currentImg.height;
  const boxRatio = rect.width / rect.height;
  let drawW = rect.width, drawH = rect.height, offsetX = 0, offsetY = 0;

  if (imgRatio > boxRatio) {
    drawH = rect.width / imgRatio;
    offsetY = (rect.height - drawH) / 2;
  } else {
    drawW = rect.height * imgRatio;
    offsetX = (rect.width - drawW) / 2;
  }

  const relX = e.clientX - rect.left - offsetX;
  const relY = e.clientY - rect.top - offsetY;

  if (relX < 0 || relY < 0 || relX > drawW || relY > drawH) return null;

  if (sampleCanvas.width !== currentImg.width || sampleCanvas.height !== currentImg.height) {
    sampleCanvas.width = currentImg.width;
    sampleCanvas.height = currentImg.height;
    sampleCtx.drawImage(currentImg, 0, 0);
  }

  const px = Math.min(currentImg.width - 1, Math.max(0, Math.floor((relX / drawW) * currentImg.width)));
  const py = Math.min(currentImg.height - 1, Math.max(0, Math.floor((relY / drawH) * currentImg.height)));
  const data = sampleCtx.getImageData(px, py, 1, 1).data;

  return {
    r: data[0],
    g: data[1],
    b: data[2],
    hex: rgbToHex(data[0], data[1], data[2]),
    rgbStr: `rgb(${data[0]}, ${data[1]}, ${data[2]})`,
    hslStr: rgbToHsl(data[0], data[1], data[2])
  };
}

if (inspectWrap) {
  inspectWrap.addEventListener('mousemove', (e) => {
    const color = getPixelUnderCursor(e);
    if (!color) {
      hoverLoupe.style.display = 'none';
      return;
    }
    const mode = copyFormatSelect.value;
    const label = mode === 'rgb' ? color.rgbStr : (mode === 'hsl' ? color.hslStr : color.hex);

    hoverLoupe.style.display = 'flex';
    hoverLoupe.style.left = `${e.clientX}px`;
    hoverLoupe.style.top = `${e.clientY}px`;
    loupeSwatch.style.background = color.hex;
    loupeCode.textContent = label;
  });

  inspectWrap.addEventListener('mouseleave', () => {
    hoverLoupe.style.display = 'none';
  });

  inspectWrap.addEventListener('click', (e) => {
    const color = getPixelUnderCursor(e);
    if (!color) return;

    const mode = copyFormatSelect.value;
    const codeText = mode === 'rgb' ? color.rgbStr : (mode === 'hsl' ? color.hslStr : color.hex);

    // Añadir muestra manual al inicio de la paleta si no existe ya
    const exists = extractedPalette.some(c => c.hex === color.hex && c.manual);
    if (!exists) {
      extractedPalette.unshift({
        ...color,
        pct: null,
        manual: true
      });
      renderPalette();
    }

    navigator.clipboard.writeText(codeText);
    showToast(`🖋️ Color capturado y copiado: ${codeText}`);
  });
}

// Actualizar renderPalette para distinguir muestras manuales del cuentagotas
const origRenderPalette = renderPalette;
renderPalette = function() {
  const mode = copyFormatSelect.value;
  swatchesGrid.innerHTML = '';
  paletteStrip.innerHTML = '';

  extractedPalette.forEach(item => {
    if (!item.manual) {
      const seg = document.createElement('div');
      seg.style.cssText = `flex: ${item.pct}; background: ${item.hex}; height: 100%;`;
      paletteStrip.appendChild(seg);
    }

    const codeText = mode === 'rgb' ? item.rgbStr : (mode === 'hsl' ? item.hslStr : item.hex);
    const subLabel = item.manual ? '🖋️ Muestra manual • Copiar' : `${item.pct}% de presencia • Copiar`;

    const card = document.createElement('button');
    card.type = 'button';
    card.style.cssText = `display:flex;flex-direction:column;text-align:left;padding:0;border-radius:14px;overflow:hidden;border:1px solid ${item.manual ? 'rgba(56,189,248,0.45)' : 'rgba(255,255,255,0.1)'};background:rgba(255,255,255,0.03);cursor:pointer;color:inherit;transition:transform 0.2s ease;`;
    card.onmouseenter = () => card.style.transform = 'translateY(-3px)';
    card.onmouseleave = () => card.style.transform = 'translateY(0)';

    card.innerHTML = `
      <div style="height: 68px; width: 100%; background: ${item.hex};"></div>
      <div style="padding: 10px 12px;">
        <div style="font-weight: 700; font-size: 13px; letter-spacing: 0.3px;">${codeText}</div>
        <div style="font-size: 11px; opacity: 0.7; margin-top: 2px;">${subLabel}</div>
      </div>
    `;

    card.addEventListener('click', () => {
      navigator.clipboard.writeText(codeText);
      showToast(`Copiado: ${codeText}`);
    });

    swatchesGrid.appendChild(card);
  });
};
