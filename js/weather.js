// ============================================================
// weather.js — Race Weekend Weather
// Live weather for the next race's circuit location using the
// free Open-Meteo API (no key required). Shown as a Home widget.
// ============================================================

const WEATHER_ICONS = {
  0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️',
  45: '🌫️', 48: '🌫️',
  51: '🌦️', 53: '🌦️', 55: '🌦️',
  61: '🌧️', 63: '🌧️', 65: '🌧️',
  71: '🌨️', 73: '🌨️', 75: '🌨️',
  80: '🌦️', 81: '🌧️', 82: '⛈️',
  95: '⛈️', 96: '⛈️', 99: '⛈️',
};

function initWeatherWidget() {
  loadWeather();
}

async function loadWeather() {
  const wrap = document.getElementById('weatherWidget');
  if (!wrap) return;
  try {
    const races = await PitHubAPI.getSeasonRaces();
    const next = PitHubAPI.nextRace(races);
    if (!next) { wrap.innerHTML = ''; return; }

    const lat = parseFloat(next.Circuit.Location.lat);
    const lon = parseFloat(next.Circuit.Location.long);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) { wrap.innerHTML = ''; return; }

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,precipitation_probability,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=5&timezone=auto`;
    const res = await fetch(url);
    const data = await res.json();

    const current = data.current;
    const icon = WEATHER_ICONS[current.weather_code] || '🌡️';

    const dailyHtml = data.daily.time.slice(0, 4).map((date, i) => {
      const d = new Date(date);
      const dIcon = WEATHER_ICONS[data.daily.precipitation_probability_max?.[i] > 50 ? 61 : 1] || '🌤️';
      return `
        <div class="weather-day">
          <span class="weather-day-label">${d.toLocaleDateString(undefined, { weekday: 'short' })}</span>
          <span class="weather-day-icon">${dIcon}</span>
          <span class="weather-day-temp">${Math.round(data.daily.temperature_2m_max[i])}° / ${Math.round(data.daily.temperature_2m_min[i])}°</span>
          <span class="weather-day-rain">${data.daily.precipitation_probability_max?.[i] ?? 0}% 🌧️</span>
        </div>`;
    }).join('');

    wrap.innerHTML = `
      <div class="weather-card">
        <div class="weather-now">
          <span class="weather-icon-big">${icon}</span>
          <div>
            <p class="weather-temp">${Math.round(current.temperature_2m)}°C</p>
            <p class="weather-location">${next.Circuit.Location.locality}, ${next.Circuit.Location.country}</p>
          </div>
          <div class="weather-extra">
            <span>💨 ${Math.round(current.wind_speed_10m)} km/h</span>
            <span>🌧️ ${current.precipitation_probability ?? 0}% chance</span>
          </div>
        </div>
        <div class="weather-forecast">${dailyHtml}</div>
      </div>`;
  } catch (err) {
    wrap.innerHTML = '<p class="loading-text">Could not load weather.</p>';
    console.error(err);
  }
}
