const dropZone = document.getElementById('drop-zone');
const globalOverlay = document.getElementById('global-overlay');
const fileInput = document.getElementById('file-input');
const formatSelect = document.getElementById('format');
const qualityInput = document.getElementById('quality');
const qualityVal = document.getElementById('quality-val');
const maxWidthInput = document.getElementById('max-width');
const fileList = document.getElementById('file-list');
const actionsBar = document.getElementById('actions-bar');
const counter = document.getElementById('counter');
const totalSavedEl = document.getElementById('total-saved');
const clearBtn = document.getElementById('clear-btn');
const zipBtn = document.getElementById('zip-btn');
const presetBtns = document.querySelectorAll('.preset-btn');
const toastEl = document.getElementById('toast');

const compareModal = document.getElementById('compare-modal');
const modalClose = document.getElementById('modal-close');
const modalTitle = document.getElementById('modal-title');
const compareContainer = document.getElementById('compare-container');
const imgBefore = document.getElementById('img-before');
const imgAfter = document.getElementById('img-after');
const beforeWrap = document.getElementById('before-wrap');
const sliderLine = document.getElementById('slider-line');

let convertedFiles = [];
let dragCounter = 0;
let isDraggingSlider = false;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
}

presetBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    presetBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    formatSelect.value = btn.dataset.format;
    qualityInput.value = btn.dataset.quality;
    qualityVal.textContent = btn.dataset.quality;
    maxWidthInput.value = btn.dataset.width;
    showToast(`Perfil aplicado: ${btn.textContent.trim()}`);
  });
});

qualityInput.addEventListener('input', () => {
  qualityVal.textContent = qualityInput.value;
});

window.addEventListener('dragenter', (e) => {
  e.preventDefault();
  dragCounter++;
  globalOverlay.classList.add('active');
});

window.addEventListener('dragleave', (e) => {
  e.preventDefault();
  dragCounter--;
  if (dragCounter <= 0) {
    dragCounter = 0;
    globalOverlay.classList.remove('active');
  }
});

window.addEventListener('dragover', (e) => e.preventDefault());

window.addEventListener('drop', (e) => {
  e.preventDefault();
  dragCounter = 0;
  globalOverlay.classList.remove('active');
  if (e.dataTransfer.files.length > 0) {
    handleFiles(e.dataTransfer.files);
  }
});

dropZone.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', (e) => {
  handleFiles(e.target.files);
  fileInput.value = '';
});

window.addEventListener('paste', (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  const files = [];
  for (let item of items) {
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) files.push(file);
    }
  }
  if (files.length > 0) {
    handleFiles(files);
    showToast('Imagen pegada desde el portapapeles');
  }
});

clearBtn.addEventListener('click', () => {
  convertedFiles.forEach(f => {
    URL.revokeObjectURL(f.url);
    URL.revokeObjectURL(f.originalUrl);
  });
  convertedFiles = [];
  fileList.innerHTML = '';
  updateActionsBar();
  showToast('Lista limpiada');
});

zipBtn.addEventListener('click', async () => {
  if (convertedFiles.length === 0) return;
  const zip = new JSZip();
  convertedFiles.forEach(item => zip.file(item.name, item.blob));
  const content = await zip.generateAsync({ type: 'blob' });
  const zipUrl = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = zipUrl;
  a.download = 'pixelshift_optimizadas.zip';
  a.click();
  URL.revokeObjectURL(zipUrl);
  showToast('Descargando archivo ZIP...');
});
function updateActionsBar() {
  if (convertedFiles.length > 0) {
    actionsBar.style.display = 'flex';
    counter.textContent = `${convertedFiles.length} imagen(es) lista(s)`;
    zipBtn.style.display = convertedFiles.length > 5 ? 'inline-flex' : 'none';

    const totalOld = convertedFiles.reduce((acc, f) => acc + f.oldSize, 0);
    const totalNew = convertedFiles.reduce((acc, f) => acc + f.newSize, 0);
    const savedBytes = totalOld - totalNew;

    if (savedBytes > 0) {
      const savedKB = (savedBytes / 1024).toFixed(1);
      const savedPct = Math.round((savedBytes / totalOld) * 100);
      totalSavedEl.textContent = `Ahorro total: ${savedKB} KB (-${savedPct}%)`;
      totalSavedEl.style.display = 'inline-block';
    } else {
      totalSavedEl.style.display = 'none';
    }
  } else {
    actionsBar.style.display = 'none';
  }
}

function handleFiles(files) {
  let count = 0;
  Array.from(files).forEach(file => {
    if (!file.type.startsWith('image/')) return;
    count++;
    convertImage(file);
  });
  if (count > 0) {
    showToast(`Procesando ${count} imagen(es)...`);
  }
}

function convertImage(file) {
  const originalUrl = URL.createObjectURL(file);
  const img = new Image();

  img.onload = () => {
    let targetWidth = img.width;
    let targetHeight = img.height;
    const maxWidth = parseInt(maxWidthInput.value);

    if (maxWidth && targetWidth > maxWidth) {
      const ratio = maxWidth / targetWidth;
      targetWidth = maxWidth;
      targetHeight = Math.round(img.height * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');

    if (formatSelect.value === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const format = formatSelect.value;
    const quality = parseInt(qualityInput.value) / 100;
    const ext = format.split('/')[1].replace('jpeg', 'jpg');
    const baseName = file.name ? file.name.replace(/\.[^/.]+$/, "") : `captura-${Date.now()}`;
    const newName = `${baseName}.${ext}`;

    canvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const oldKB = (file.size / 1024).toFixed(1);
      const newKB = (blob.size / 1024).toFixed(1);
      const savings = Math.round((1 - (blob.size / file.size)) * 100);

      const fileObj = {
        name: newName,
        blob,
        url,
        originalUrl,
        oldSize: file.size,
        newSize: blob.size
      };

      convertedFiles.push(fileObj);
      addResultToUI(fileObj, oldKB, newKB, savings, `${targetWidth}x${targetHeight}`);
      updateActionsBar();
    }, format, quality);
  };

  img.src = originalUrl;
}

function addResultToUI(fileObj, oldKB, newKB, savings, dimensions) {
  const item = document.createElement('div');
  item.className = 'file-item';
  const savingsText = savings > 0 ? `<span class="badge-save">(-${savings}%)</span>` : '';

  item.innerHTML = `
    <div class="file-info" title="Haz clic para comparar antes y después">
      <img src="${fileObj.url}" class="thumb" alt="preview">
      <div class="file-meta">
        <span class="file-name">${fileObj.name}</span>
        <span class="file-stats">${oldKB} KB → <strong>${newKB} KB</strong> ${savingsText} • ${dimensions}px</span>
      </div>
    </div>
    <div class="item-actions">
<button type="button" class="btn btn-secondary btn-compare"><svg class="icon-xs" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg> Comparar</button>
      <a href="${fileObj.url}" download="${fileObj.name}" class="btn btn-primary">Descargar</a>
    </div>
  `;

  const openCompare = () => openComparator(fileObj);
  item.querySelector('.file-info').addEventListener('click', openCompare);
  item.querySelector('.btn-compare').addEventListener('click', openCompare);

  fileList.prepend(item);
}

function openComparator(fileObj) {
  const oldKB = (fileObj.oldSize / 1024).toFixed(1);
  const newKB = (fileObj.newSize / 1024).toFixed(1);
  const savings = Math.round((1 - (fileObj.newSize / fileObj.oldSize)) * 100);

  modalTitle.textContent = fileObj.name;
  document.getElementById('modal-weights').textContent = 
    `Original: ${oldKB} KB  •  Optimizada: ${newKB} KB ${savings > 0 ? `(-${savings}%)` : ''}`;
  document.getElementById('label-before').textContent = `◀ Original (${oldKB} KB)`;
  document.getElementById('label-after').textContent = `Optimizada (${newKB} KB) ▶`;

  imgBefore.src = fileObj.originalUrl;
  imgAfter.src = fileObj.url;
  setSliderPosition(50);
  compareModal.classList.add('open');

  requestAnimationFrame(() => {
    imgBefore.style.width = `${compareContainer.offsetWidth}px`;
  });
}

function setSliderPosition(percent) {
  const clamped = Math.max(0, Math.min(100, percent));
  beforeWrap.style.width = `${clamped}%`;
  sliderLine.style.left = `${clamped}%`;
}

function updateSliderFromEvent(clientX) {
  const rect = compareContainer.getBoundingClientRect();
  const pos = ((clientX - rect.left) / rect.width) * 100;
  setSliderPosition(pos);
}

compareContainer.addEventListener('mousedown', (e) => {
  isDraggingSlider = true;
  updateSliderFromEvent(e.clientX);
});

window.addEventListener('mousemove', (e) => {
  if (!isDraggingSlider) return;
  updateSliderFromEvent(e.clientX);
});

window.addEventListener('mouseup', () => {
  isDraggingSlider = false;
});

compareContainer.addEventListener('touchstart', (e) => {
  isDraggingSlider = true;
  updateSliderFromEvent(e.touches[0].clientX);
});

window.addEventListener('touchmove', (e) => {
  if (!isDraggingSlider) return;
  updateSliderFromEvent(e.touches[0].clientX);
});

window.addEventListener('touchend', () => {
  isDraggingSlider = false;
});

window.addEventListener('resize', () => {
  if (compareModal.classList.contains('open')) {
    imgBefore.style.width = `${compareContainer.offsetWidth}px`;
  }
});

modalClose.addEventListener('click', () => compareModal.classList.remove('open'));
compareModal.addEventListener('click', (e) => {
  if (e.target === compareModal) compareModal.classList.remove('open');
});

// Recibir imagen si fue arrastrada desde la pantalla principal (index.html)
window.addEventListener('DOMContentLoaded', () => {
  const handoffData = sessionStorage.getItem('pixelshift-handoff-img');
  const handoffName = sessionStorage.getItem('pixelshift-handoff-name') || 'imagen.png';
  if (handoffData) {
    sessionStorage.removeItem('pixelshift-handoff-img');
    sessionStorage.removeItem('pixelshift-handoff-name');
    fetch(handoffData)
      .then(res => res.blob())
      .then(blob => {
        const file = new File([blob], handoffName, { type: blob.type });
        handleFiles([file]);
      });
  }
});
