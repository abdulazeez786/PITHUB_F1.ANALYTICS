// ============================================================
// theme.js — Feature 10: Dark / Light Theme Toggle
// Swaps CSS variables via data-theme on <html>, persists in
// localStorage so preference survives page reloads.
// ============================================================

function initTheme() {
  const btn = document.getElementById('themeToggleBtn');
  const saved = localStorage.getItem('pithub-theme') || 'dark';
  applyTheme(saved);

  btn.addEventListener('click', () => {
    const current = document.documentElement.dataset.theme || 'dark';
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('pithub-theme', theme);
  document.getElementById('themeToggleBtn').textContent = theme === 'dark' ? '🌙' : '☀️';
}
