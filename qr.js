document.addEventListener('DOMContentLoaded', () => {
  const modeTabs = document.querySelectorAll('.qr-tab');
  const panels = {
    url: document.getElementById('panel-url'),
    wifi: document.getElementById('panel-wifi'),
    wa: document.getElementById('panel-wa'),
    text: document.getElementById('panel-text')
  };

  const urlInput = document.getElementById('qr-url-input');
  const wifiSsid = document.getElementById('qr-wifi-ssid');
  const wifiPass = document.getElementById('qr-wifi-pass');
  const wifiType = document.getElementById('qr-wifi-type');
  const waPhone = document.getElementById('qr-wa-phone');
  const waMsg = document.getElementById('qr-wa-msg');
  const textInput = document.getElementById('qr-text-input');

  const fgColorInput = document.getElementById('qr-fg-color');
  const bgColorInput = document.getElementById('qr-bg-color');
  const sizeSelect = document.getElementById('qr-size-select');

  const logoInput = document.getElementById('qr-logo-input');
  const clearLogoBtn = document.getElementById('qr-clear-logo');
  const finalCanvas = document.getElementById('qr-final-canvas');
  const tempHolder = document.getElementById('qr-temp-holder');
  const copyBtn = document.getElementById('qr-copy-btn');
  const dlBtns = document.querySelectorAll('.qr-dl-btn');
  const toastEl = document.getElementById('toast');

  let currentMode = 'url';
  let centerLogoImg = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 2500);
  }

  function getPayload() {
    if (currentMode === 'url') {
      return urlInput.value.trim() || 'https://github.io';
    }
    if (currentMode === 'wifi') {
      const ssid = wifiSsid.value.trim() || 'MiWiFi';
      const pass = wifiPass.value;
      const type = wifiType.value;
      return `WIFI:T:${type};S:${ssid};P:${pass};;`;
    }
    if (currentMode === 'wa') {
      const phone = waPhone.value.replace(/\D/g, '') || '573000000000';
      const msg = encodeURIComponent(waMsg.value.trim());
      return msg ? `https://wa.me{phone}?text=${msg}` : `https://wa.me{phone}`;
    }
    return textInput.value.trim() || 'KATHAROS Studio QR';
  }

  function renderQR() {
    if (typeof QRCode === 'undefined') return;
    const payload = getPayload();
    const exportSize = parseInt(sizeSelect.value, 10) || 1024;
    const fg = fgColorInput.value;
    const bg = bgColorInput.value;

    tempHolder.innerHTML = '';
    new QRCode(tempHolder, {
      text: payload,
      width: exportSize,
      height: exportSize,
      colorDark: fg,
      colorLight: bg,
      correctLevel: QRCode.CorrectLevel.H
    });

    setTimeout(() => {
      const srcCanvas = tempHolder.querySelector('canvas');
      if (!srcCanvas) return;

      const margin = Math.round(exportSize * 0.06);
      finalCanvas.width = exportSize;
      finalCanvas.height = exportSize;
      const ctx = finalCanvas.getContext('2d');

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, exportSize, exportSize);
      ctx.drawImage(srcCanvas, margin, margin, exportSize - margin * 2, exportSize - margin * 2);

      if (centerLogoImg) {
        const logoBox = Math.round(exportSize * 0.22);
        const pos = Math.round((exportSize - logoBox) / 2);
        const pad = Math.round(logoBox * 0.12);

        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.roundRect(pos - pad, pos - pad, logoBox + pad * 2, logoBox + pad * 2, Math.round(logoBox * 0.2));
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(pos, pos, logoBox, logoBox, Math.round(logoBox * 0.16));
        ctx.clip();
        ctx.drawImage(centerLogoImg, pos, pos, logoBox, logoBox);
        ctx.restore();
      }
    }, 15);
  }

  modeTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      modeTabs.forEach(t => {
        t.classList.remove('active', 'btn-primary');
        t.classList.add('btn-secondary');
      });
      tab.classList.add('active', 'btn-primary');
      tab.classList.remove('btn-secondary');

      currentMode = tab.dataset.mode;
      Object.entries(panels).forEach(([key, el]) => {
        el.style.display = key === currentMode ? 'flex' : 'none';
      });
      renderQR();
    });
  });

  [urlInput, wifiSsid, wifiPass, wifiType, waPhone, waMsg, textInput, fgColorInput, bgColorInput, sizeSelect].forEach(el => {
    el.addEventListener('input', renderQR);
  });

  logoInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        centerLogoImg = img;
        clearLogoBtn.style.display = 'inline-flex';
        renderQR();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  clearLogoBtn.addEventListener('click', () => {
    centerLogoImg = null;
    logoInput.value = '';
    clearLogoBtn.style.display = 'none';
    renderQR();
  });

  dlBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const fmt = btn.dataset.format;
      const mime = fmt === 'webp' ? 'image/webp' : fmt === 'jpeg' ? 'image/jpeg' : 'image/png';
      const ext = fmt === 'jpeg' ? 'jpg' : fmt;
      const link = document.createElement('a');
      link.download = `katharos-qr-${currentMode}.${ext}`;
      link.href = finalCanvas.toDataURL(mime, 0.94);
      link.click();
      showToast(`QR descargado en ${ext.toUpperCase()}`);
    });
  });

  copyBtn.addEventListener('click', () => {
    finalCanvas.toBlob(async (blob) => {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        showToast('QR copiado al portapapeles');
      } catch {
        showToast('No se pudo copiar automáticamente');
      }
    });
  });

  const themeToggle = document.getElementById('theme-toggle');
  const themeLabel = document.getElementById('theme-label');
  const savedTheme = localStorage.getItem('katharos-theme') || 'neon';
  if (savedTheme === 'studio') {
    document.body.classList.add('theme-studio');
    if (themeLabel) themeLabel.textContent = 'Studio Cyan';
  }
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const isStudio = document.body.classList.toggle('theme-studio');
      const next = isStudio ? 'studio' : 'neon';
      localStorage.setItem('katharos-theme', next);
      if (themeLabel) themeLabel.textContent = isStudio ? 'Studio Cyan' : 'Neon / Chic';
    });
  }

  renderQR();
});
