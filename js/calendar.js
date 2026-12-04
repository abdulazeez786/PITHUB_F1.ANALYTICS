// ============================================================
// calendar.js
// FEATURE 02 — Race Calendar
// A vertical list of race cards with an explicit status badge
// (LIVE NOW / UPCOMING / COMPLETED — not just visual dimming),
// full session schedule in local time, and a real circuit outline
// with turns, sectors, and estimated DRS zones.
// ============================================================

const COUNTRY_FLAGS = {
  Australia: '🇦🇺', China: '🇨🇳', Japan: '🇯🇵', Bahrain: '🇧🇭',
  'Saudi Arabia': '🇸🇦', USA: '🇺🇸', 'United States': '🇺🇸',
  Italy: '🇮🇹', Monaco: '🇲🇨', Spain: '🇪🇸', Canada: '🇨🇦',
  Austria: '🇦🇹', UK: '🇬🇧', 'United Kingdom': '🇬🇧', Belgium: '🇧🇪',
  Hungary: '🇭🇺', Netherlands: '🇳🇱', Azerbaijan: '🇦🇿',
  Singapore: '🇸🇬', Mexico: '🇲🇽', Brazil: '🇧🇷', Qatar: '🇶🇦',
  UAE: '🇦🇪', 'United Arab Emirates': '🇦🇪', Germany: '🇩🇪',
  France: '🇫🇷', Portugal: '🇵🇹', Turkey: '🇹🇷', Russia: '🇷🇺',
  'South Africa': '🇿🇦', Argentina: '🇦🇷', Malaysia: '🇲🇾',
};

function countryFlag(country) { return COUNTRY_FLAGS[country] || '🏁'; }
function formatShortDate(date) { return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); }

function countdownLabel(raceDate, status) {
  if (status === 'live') return 'LIVE NOW';
  if (status === 'completed') return 'Completed';
  const now = new Date();
  const diffDays = Math.ceil((raceDate - now) / 86400000);
  if (diffDays > 1) return `in ${diffDays}d`;
  if (diffDays === 1) return 'Tomorrow';
  return 'Today';
}

const STATUS_LABELS = { upcoming: 'UPCOMING', live: 'LIVE NOW', completed: 'COMPLETED' };

let calendarRacesCache = [];
let calendarFilter = 'all';

function initCalendar() {
  loadRaceCalendar();
}

async function loadRaceCalendar() {
  const list = document.getElementById('raceGrid');
  try {
    const races = await PitHubAPI.getSeasonRaces();
    calendarRacesCache = races;
    renderCalendarFilterBar(list.parentElement);
    renderCalendarList(races);

    races.forEach((race) => {
      const container = document.getElementById(`track-${race.round}`);
      if (container) renderCircuitVisual(race.Circuit.circuitId, container);
    });

    addToSearchIndex(races.map(r => ({
      type: 'Race', label: r.raceName, action: 'nav', value: 'calendar'
    })));
  } catch (err) {
    list.innerHTML = '<p class="loading-text">Could not load the race calendar. Please refresh.</p>';
    console.error(err);
  }
}

function renderCalendarFilterBar(parent) {
  if (document.getElementById('calendarFilterBar')) return;
  const bar = document.createElement('div');
  bar.className = 'tabs';
  bar.id = 'calendarFilterBar';
  bar.style.marginBottom = '18px';
  bar.innerHTML = `
    <button class="tab is-active" data-filter="all">All</button>
    <button class="tab" data-filter="live">🔴 Live</button>
    <button class="tab" data-filter="upcoming">Upcoming</button>
    <button class="tab" data-filter="completed">Completed</button>`;
  parent.insertBefore(bar, document.getElementById('raceGrid'));

  bar.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      bar.querySelectorAll('.tab').forEach(t => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      calendarFilter = tab.dataset.filter;
      renderCalendarList(calendarRacesCache);
      calendarRacesCache.forEach((race) => {
        const container = document.getElementById(`track-${race.round}`);
        if (container) renderCircuitVisual(race.Circuit.circuitId, container);
      });
    });
  });
}

function renderCalendarList(races) {
  const list = document.getElementById('raceGrid');
  const filtered = calendarFilter === 'all'
    ? races
    : races.filter(r => PitHubAPI.raceStatus(r) === calendarFilter);

  if (!filtered.length) {
    list.innerHTML = `<p class="loading-text">No ${calendarFilter} races.</p>`;
    return;
  }

  list.innerHTML = filtered.map((race) => buildRaceCardHtml(race)).join('');

  list.querySelectorAll('.bell-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.reminderKey;
      const isSet = toggleReminder(key, {
        time: btn.dataset.reminderTime,
        label: btn.dataset.reminderLabel,
      });
      btn.textContent = isSet ? '🔔' : '🔕';
      btn.classList.toggle('is-set', isSet);
      if (isSet && (!('Notification' in window) || Notification.permission === 'default')) {
        Notification.requestPermission?.();
      }
    });
  });
}

function buildRaceCardHtml(race) {
  const raceDate = new Date(`${race.date}T${race.time || '00:00:00Z'}`);
  const status = PitHubAPI.raceStatus(race);

  const sessionDates = PitHubAPI.SESSION_KEYS.map(({ key }) => race[key])
    .filter(Boolean)
    .map((s) => new Date(`${s.date}T${s.time || '00:00:00Z'}`));
  const weekendStart = sessionDates.length ? new Date(Math.min(...sessionDates)) : raceDate;
  const dateRange = `${formatShortDate(weekendStart)} &middot; ${formatShortDate(raceDate)}`;

  const lat = parseFloat(race.Circuit.Location.lat);
  const lon = parseFloat(race.Circuit.Location.long);
  const mapsUrl = buildMapsUrl(race, lat, lon);

  const sessions = [];
  PitHubAPI.SESSION_KEYS.forEach(({ key, label }) => {
    if (race[key]) sessions.push({ key, label, iso: `${race[key].date}T${race[key].time || '00:00:00Z'}`, ...formatSessionTime(race[key].date, race[key].time) });
  });
  sessions.push({ key: 'Race', label: 'Race', iso: `${race.date}T${race.time || '00:00:00Z'}`, ...formatSessionTime(race.date, race.time) });

  const sessionRows = sessions
    .map((s) => {
      const reminderKey = `${race.round}-${s.key}`;
      const set = typeof isReminderSet === 'function' && isReminderSet(reminderKey);
      return `
        <div class="session-row-compact">
          <span>${s.label}</span>
          <span class="session-row-right">
            ${s.local}
            <button class="bell-btn ${set ? 'is-set' : ''}" data-reminder-key="${reminderKey}"
              data-reminder-time="${s.iso}" data-reminder-label="${race.raceName} — ${s.label}"
              title="Remind me">${set ? '🔔' : '🔕'}</button>
          </span>
        </div>`;
    })
    .join('');

  return `
    <div class="race-card status-${status}">
      <div class="race-status-banner status-${status}">
        ${status === 'live' ? '<span class="live-dot-sm"></span>' : ''}
        ${STATUS_LABELS[status]}
      </div>
      <div class="race-card-top">
        <span class="race-round-badge">${race.round}</span>
        <span class="race-flag">${countryFlag(race.Circuit.Location.country)}</span>
        <div class="race-card-titles">
          <h3 class="race-name">${race.raceName} &middot; ${race.Circuit.Location.locality}</h3>
          <p class="race-dates">${dateRange}</p>
        </div>
        <span class="race-countdown-chip status-${status}">${countdownLabel(raceDate, status)}</span>
      </div>

      <div class="race-card-body">
        <div class="race-sessions">${sessionRows}</div>
        <div class="race-track" id="track-${race.round}"></div>
      </div>

      <a class="maps-link-inline" href="${mapsUrl}" target="_blank" rel="noopener">
        📍 Visit Circuit on Google Maps
      </a>
    </div>`;
}

function formatSessionTime(dateStr, timeStr) {
  if (!dateStr) return { local: 'TBC' };
  const d = new Date(`${dateStr}T${timeStr || '00:00:00Z'}`);
  return { local: d.toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' }) };
}
