// ============================================================
// notifications.js — Feature 10: Session Reminders
// Client-side only: checks upcoming sessions every 30s while the
// tab is open/backgrounded and fires a browser notification 10
// minutes before each one. No server, so it only works while this
// tab is open — that limitation is stated in the UI itself.
// ============================================================

let reminderList = JSON.parse(localStorage.getItem('pithub-reminders') || '[]');
let notifyCheckTimer = null;

function initNotifications() {
  const btn = document.getElementById('notifyBtn');
  const panel = document.getElementById('notifyPanel');
  const closeBtn = document.getElementById('notifyPanelClose');
  const enableBtn = document.getElementById('notifyEnableBtn');

  btn.addEventListener('click', () => {
    panel.classList.toggle('is-open');
    renderReminderList();
  });
  closeBtn.addEventListener('click', () => panel.classList.remove('is-open'));

  document.addEventListener('click', (e) => {
    if (!panel.contains(e.target) && e.target !== btn) panel.classList.remove('is-open');
  });

  enableBtn.addEventListener('click', async () => {
    if (!('Notification' in window)) {
      enableBtn.textContent = 'Not supported in this browser';
      return;
    }
    const perm = await Notification.requestPermission();
    enableBtn.textContent = perm === 'granted' ? '✅ Notifications Enabled' : 'Permission denied';
  });

  if ('Notification' in window && Notification.permission === 'granted') {
    enableBtn.textContent = '✅ Notifications Enabled';
  }

  startReminderChecker();
  renderReminderList();
}

function saveReminders() {
  localStorage.setItem('pithub-reminders', JSON.stringify(reminderList));
}

// Called from Calendar cards' 🔔 buttons
function toggleReminder(sessionKey, meta) {
  const idx = reminderList.findIndex(r => r.key === sessionKey);
  if (idx > -1) {
    reminderList.splice(idx, 1);
  } else {
    reminderList.push({ key: sessionKey, ...meta, notified: false });
  }
  saveReminders();
  renderReminderList();
  return idx === -1; // true if now set
}

function isReminderSet(sessionKey) {
  return reminderList.some(r => r.key === sessionKey);
}

function renderReminderList() {
  const list = document.getElementById('notifyList');
  const upcoming = reminderList
    .filter(r => new Date(r.time) > new Date())
    .sort((a, b) => new Date(a.time) - new Date(b.time));

  if (!upcoming.length) {
    list.innerHTML = '<p class="loading-text">No reminders set yet. Use the 🔔 button next to any session in the Calendar.</p>';
    return;
  }

  list.innerHTML = upcoming.map(r => `
    <div class="fav-item">
      <span class="fav-label">${r.label}</span>
      <span class="fav-type">${new Date(r.time).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
      <button class="fav-remove" data-key="${r.key}">✕</button>
    </div>`).join('');

  list.querySelectorAll('.fav-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      reminderList = reminderList.filter(r => r.key !== btn.dataset.key);
      saveReminders();
      renderReminderList();
    });
  });
}

function startReminderChecker() {
  clearInterval(notifyCheckTimer);
  notifyCheckTimer = setInterval(() => {
    const now = new Date();
    reminderList.forEach(r => {
      if (r.notified) return;
      const diffMs = new Date(r.time) - now;
      if (diffMs <= 10 * 60 * 1000 && diffMs > 0) {
        fireNotification(r);
        r.notified = true;
        saveReminders();
      }
    });
  }, 30000);
}

function fireNotification(reminder) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  new Notification('🏁 PitHub Reminder', {
    body: `${reminder.label} starts in 10 minutes`,
    icon: '',
  });
}
