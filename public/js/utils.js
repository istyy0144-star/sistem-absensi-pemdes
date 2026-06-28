// API Client
const API_URL = '/api';

const api = {
  token: () => localStorage.getItem('token'),
  headers: () => ({ 'Content-Type': 'application/json', 'Authorization': `Bearer ${api.token()}` }),

  async get(path) {
    const r = await fetch(API_URL + path, { headers: api.headers() });
    if (r.status === 401) { logout(); return null; }
    return r.json();
  },

  async post(path, data, isForm = false) {
    const opts = { method: 'POST', headers: isForm ? { 'Authorization': `Bearer ${api.token()}` } : api.headers(), body: isForm ? data : JSON.stringify(data) };
    const r = await fetch(API_URL + path, opts);
    return { ok: r.ok, status: r.status, data: await r.json() };
  },

  async put(path, data) {
    const r = await fetch(API_URL + path, { method: 'PUT', headers: api.headers(), body: JSON.stringify(data) });
    return { ok: r.ok, data: await r.json() };
  },

  async delete(path) {
    const r = await fetch(API_URL + path, { method: 'DELETE', headers: api.headers() });
    return { ok: r.ok, data: await r.json() };
  }
};

// Alert helper
function showAlert(msg, type = 'success', container = 'alertBox') {
  const box = document.getElementById(container);
  if (!box) { alert(msg); return; }
  box.innerHTML = `<div class="alert alert-${type}">${msg}</div>`;
  if (type === 'success') setTimeout(() => box.innerHTML = '', 3000);
}

// Format currency
function formatRp(n) {
  return 'Rp ' + (n || 0).toLocaleString('id-ID');
}

// Format date
function formatTgl(d) {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('id-ID', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
}

// Status badge
function statusBadge(s) {
  const map = { hadir: 'success', izin: 'info', sakit: 'warning', cuti: 'secondary', tugas_luar: 'info', alpa: 'danger' };
  const label = { hadir: 'Hadir', izin: 'Izin', sakit: 'Sakit', cuti: 'Cuti', tugas_luar: 'Tugas Luar', alpa: 'Alpa' };
  return `<span class="badge badge-${map[s] || 'secondary'}">${label[s] || s}</span>`;
}

// Auth helpers
function getUser() {
  try { return JSON.parse(localStorage.getItem('user')) || null; } catch { return null; }
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/';
}

// Camera helper
let videoStream = null;
async function startCamera(videoEl) {
  try {
    videoStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
    videoEl.srcObject = videoStream;
    await videoEl.play();
    return true;
  } catch (e) {
    return false;
  }
}

function stopCamera() {
  if (videoStream) { videoStream.getTracks().forEach(t => t.stop()); videoStream = null; }
}

function capturePhoto(videoEl, canvasEl) {
  const ctx = canvasEl.getContext('2d');
  canvasEl.width = videoEl.videoWidth;
  canvasEl.height = videoEl.videoHeight;
  ctx.drawImage(videoEl, 0, 0);
  return canvasEl.toDataURL('image/jpeg', 0.8);
}

// Convert base64 to blob
function dataURLtoBlob(dataurl) {
  const arr = dataurl.split(',');
  const mime = arr[0].match(/:(.*?);/)[1];
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) u8arr[n] = bstr.charCodeAt(n);
  return new Blob([u8arr], { type: mime });
}

// Clock update
function updateClock(el) {
  const now = new Date();
  el.textContent = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

// Geo location
function getLocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) { resolve({ lat: null, lng: null }); return; }
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve({ lat: null, lng: null })
    );
  });
}

// Table pagination
function renderTable(tbody, rows, cols) {
  tbody.innerHTML = rows.length === 0
    ? `<tr><td colspan="${cols}" class="text-center" style="padding:2rem;color:#999">Tidak ada data</td></tr>`
    : rows.map((r, i) => `<tr>${r}</tr>`).join('');
}
