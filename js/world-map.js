// ============================================================
// world-map.js — Feature 11: F1 World Map
// Every current-season circuit plotted on a real map (Leaflet.js
// + free OpenStreetMap tiles, no key needed). Click a pin to see
// that race's details.
// ============================================================

let worldMapInstance = null;
let worldMapInitialized = false;

function initWorldMap() {
  if (worldMapInitialized) {
    // Map was already built once — just make sure it's sized correctly
    // now that its container is visible again.
    setTimeout(() => worldMapInstance && worldMapInstance.invalidateSize(), 50);
    return;
  }
  worldMapInitialized = true;
  loadWorldMap();
}

async function loadWorldMap() {
  const container = document.getElementById('worldMap');
  try {
    const races = await PitHubAPI.getSeasonRaces();

    worldMapInstance = L.map('worldMap', {
      worldCopyJump: true,
    }).setView([25, 10], 2);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 12,
    }).addTo(worldMapInstance);

    races.forEach(race => {
      const lat = parseFloat(race.Circuit.Location.lat);
      const lon = parseFloat(race.Circuit.Location.long);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;

      const status = PitHubAPI.raceStatus(race);
      const color = status === 'live' ? '#E10600' : status === 'completed' ? '#566072' : '#9B4DFF';

      const icon = L.divIcon({
        className: 'map-pin',
        html: `<div class="map-pin-dot" style="background:${color}"></div>`,
        iconSize: [16, 16],
      });

      const marker = L.marker([lat, lon], { icon }).addTo(worldMapInstance);

      const raceDate = new Date(`${race.date}T${race.time || '00:00:00Z'}`);
      const dateStr = raceDate.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

      marker.bindPopup(`
        <div class="map-popup">
          <p class="map-popup-round">Round ${race.round} &middot; ${status.toUpperCase()}</p>
          <h4>${race.raceName}</h4>
          <p>${race.Circuit.circuitName}</p>
          <p>${race.Circuit.Location.locality}, ${race.Circuit.Location.country}</p>
          <p class="map-popup-date">${dateStr}</p>
          <a href="#calendar" class="map-popup-link">View full details →</a>
        </div>
      `);
    });

  } catch (err) {
    container.innerHTML = '<p class="loading-text">Could not load the map. Please refresh.</p>';
    console.error(err);
  }
}
