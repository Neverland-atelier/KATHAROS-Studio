document.addEventListener('DOMContentLoaded', () => {
  const engineTabs = document.querySelectorAll('.engine-tab');
  const qrControlsGroup = document.getElementById('qr-controls-group');
  const barcodeControlsGroup = document.getElementById('barcode-controls-group');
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
  const bcValueInput = document.getElementById('bc-value-input');
  const bcFormatSelect = document.getElementById('bc-format-select');
  const bcShowText = document.getElementById('bc-show-text');
  const bcErrorMsg = document.getElementById('bc-error-msg');
  const bcTempCanvas = document.getElementById('bc-temp-canvas');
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
  let currentEngine = 'qr', currentMode = 'url', centerLogoImg = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 2500);
  }

  function getPayload() {
    if (currentMode === 'url') return urlInput.value.trim() || 'https://github.com';
    if (currentMode === 'wifi') return `WIFI:T:${wifiType.value};S:${wifiSsid.value.trim() || 'MiWiFi'};P:${wifiPass.value};;`;
    if (currentMode === 'wa') {
      const phone = waPhone.value.replace(/\D/g, '') || '573000000000';
      const msg = encodeURIComponent(waMsg.value.trim());
      return msg ? `https://wa.me{phone}?text=${msg}` : `https://wa.me{phone}`;
    }
    return textInput.value.trim() || 'KATHAROS Studio QR';
  }

  function renderQR() {
    if (typeof QRCode === 'undefined') return;
    const exportSize = parseInt(sizeSelect.value, 10) || 1024;
    const fg = fgColorInput.value, bg = bgColorInput.value;
    finalCanvas.style.width = '230px'; finalCanvas.style.height = '230px';
    tempHolder.innerHTML = '';
    new QRCode(tempHolder, { text: getPayload(), width: exportSize, height: exportSize, colorDark: fg, colorLight: bg, correctLevel: QRCode.CorrectLevel.H });
    setTimeout(() => {
      const srcCanvas = tempHolder.querySelector('canvas');
      if (!srcCanvas) return;
      const margin = Math.round(exportSize * 0.06);
      finalCanvas.width = exportSize; finalCanvas.height = exportSize;
      const ctx = finalCanvas.getContext('2d');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, exportSize, exportSize);
      ctx.drawImage(srcCanvas, margin, margin, exportSize - margin * 2, exportSize - margin * 2);
      if (centerLogoImg) {
        const logoBox = Math.round(exportSize * 0.22), pos = Math.round((exportSize - logoBox) / 2), pad = Math.round(logoBox * 0.12);
        ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(pos - pad, pos - pad, logoBox + pad * 2, logoBox + pad * 2, Math.round(logoBox * 0.2)); ctx.fill();
        ctx.save(); ctx.beginPath(); ctx.roundRect(pos, pos, logoBox, logoBox, Math.round(logoBox * 0.16)); ctx.clip();
        ctx.drawImage(centerLogoImg, pos, pos, logoBox, logoBox); ctx.restore();
      }
    }, 15);
  }
  function renderBarcode() {
    if (typeof JsBarcode === 'undefined') return;
    const scaleFactor = (parseInt(sizeSelect.value, 10) || 1024) / 512;
    const fg = fgColorInput.value, bg = bgColorInput.value;
    const fmt = bcFormatSelect.value, val = bcValueInput.value.trim() || 'KATHAROS-2026';
    finalCanvas.style.width = '100%'; finalCanvas.style.height = '180px';
    try {
      JsBarcode(bcTempCanvas, val, {
        format: fmt, lineColor: fg, background: bg,
        width: 2 * scaleFactor, height: 85 * scaleFactor,
        fontSize: 16 * scaleFactor, margin: 16 * scaleFactor,
        displayValue: bcShowText.checked
      });
      bcErrorMsg.style.display = 'none';
      finalCanvas.width = bcTempCanvas.width; finalCanvas.height = bcTempCanvas.height;
      finalCanvas.getContext('2d').drawImage(bcTempCanvas, 0, 0);
    } catch { bcErrorMsg.style.display = 'block'; }
  }

  function renderActiveCode() { currentEngine === 'qr' ? renderQR() : renderBarcode(); }

  engineTabs.forEach(tab => tab.addEventListener('click', () => {
    engineTabs.forEach(t => { t.classList.remove('active', 'btn-primary'); t.classList.add('btn-secondary'); });
    tab.classList.add('active', 'btn-primary'); tab.classList.remove('btn-secondary');
    currentEngine = tab.dataset.engine;
    qrControlsGroup.style.display = currentEngine === 'qr' ? 'flex' : 'none';
    barcodeControlsGroup.style.display = currentEngine === 'barcode' ? 'flex' : 'none';
    renderActiveCode();
  }));

  modeTabs.forEach(tab => tab.addEventListener('click', () => {
    modeTabs.forEach(t => { t.classList.remove('active', 'btn-primary'); t.classList.add('btn-secondary'); });
    tab.classList.add('active', 'btn-primary'); tab.classList.remove('btn-secondary');
    currentMode = tab.dataset.mode;
    Object.entries(panels).forEach(([k, el]) => { el.style.display = k === currentMode ? 'flex' : 'none'; });
    renderQR();
  }));
  [urlInput, wifiSsid, wifiPass, wifiType, waPhone, waMsg, textInput, fgColorInput, bgColorInput, sizeSelect, bcValueInput, bcFormatSelect, bcShowText].forEach(el => {
    el.addEventListener('input', renderActiveCode); el.addEventListener('change', renderActiveCode);
  });

  logoInput.addEventListener('change', (e) => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => { centerLogoImg = img; clearLogoBtn.style.display = 'inline-flex'; renderQR(); };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  clearLogoBtn.addEventListener('click', () => { centerLogoImg = null; logoInput.value = ''; clearLogoBtn.style.display = 'none'; renderQR(); });

  dlBtns.forEach(btn => btn.addEventListener('click', () => {
    const fmt = btn.dataset.format;
    const mime = fmt === 'webp' ? 'image/webp' : fmt === 'jpeg' ? 'image/jpeg' : 'image/png';
    const ext = fmt === 'jpeg' ? 'jpg' : fmt;
    const prefix = currentEngine === 'qr' ? `katharos-qr-${currentMode}` : `katharos-barcode-${bcFormatSelect.value.toLowerCase()}`;
    const link = document.createElement('a'); link.download = `${prefix}.${ext}`; link.href = finalCanvas.toDataURL(mime, 0.94); link.click();
    showToast(`Código descargado en ${ext.toUpperCase()}`);
  }));

  copyBtn.addEventListener('click', () => finalCanvas.toBlob(async (b) => {
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); showToast('Copiado'); } catch {}
  }));
  const tBtn = document.getElementById('theme-toggle'), tLbl = document.getElementById('theme-label');
  if (localStorage.getItem('katharos-theme') === 'studio') { document.body.classList.add('theme-studio'); if (tLbl) tLbl.textContent = 'Studio Cyan'; }
  if (tBtn) tBtn.addEventListener('click', () => {
    const s = document.body.classList.toggle('theme-studio');
    localStorage.setItem('katharos-theme', s ? 'studio' : 'neon');
    if (tLbl) tLbl.textContent = s ? 'Studio Cyan' : 'Neon / Chic';
  });
  renderActiveCode();
});
