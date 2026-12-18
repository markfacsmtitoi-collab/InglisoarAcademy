window.inglisoarAuth = {
  getSession() {
    try {
      return JSON.parse(localStorage.getItem('inglisoar-session') || 'null');
    } catch (_) {
      return null;
    }
  },
  requireLogin() {
    const s = this.getSession();
    if (!s || !s.role) {
      window.location.replace('./login.html');
      return null;
    }
    return s;
  },
  logout() {
    window.inglisoarMic?.stop?.();
    try {
      if (typeof stopAudio === 'function') stopAudio();
    } catch (_) {}
    localStorage.removeItem('inglisoar-session');
    window.location.replace('./login.html');
  },
  renderBadge(containerId = 'userSessionBar') {
    const s = this.getSession();
    const el = document.getElementById(containerId);
    if (!s || !el) return;
    const roleLabel = s.role === 'guru' ? '👩‍🏫 Guru' : `👦 Siswa${s.kelas ? ' · ' + s.kelas : ''}`;
    el.innerHTML = `
      <span class="session-pill">${roleLabel}: <strong>${s.name || 'Pengguna'}</strong></span>
      <button type="button" class="logout-btn" onclick="window.inglisoarAuth.logout()">Keluar</button>
    `;
  }
};

document.addEventListener('DOMContentLoaded', () => {
  if (window.inglisoarAuth.requireLogin()) {
    window.inglisoarAuth.renderBadge();
  }
});