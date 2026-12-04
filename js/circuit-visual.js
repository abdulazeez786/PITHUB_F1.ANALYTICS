// ============================================================
// circuit-visual.js
// Builds an enhanced circuit diagram from bundled real track
// geometry (see assets/circuits/, MIT-licensed — attribution in
// assets/circuits/ATTRIBUTION.md): a 3-color "sector" split, turn
// markers, an estimated DRS zone, and a start/finish marker.
//
// Honesty note (also surfaced in the UI caption): turn count and
// sector splits are geometric approximations computed from the
// track outline itself, not official FIA sector timing or DRS
// zone data — that data isn't published anywhere freely reusable.
// ============================================================

function projectTrackPoints(coords, viewW = 260, viewH = 170, padding = 16) {
  const avgLatRad = (coords.reduce((s, c) => s + c[1], 0) / coords.length) * (Math.PI / 180);
  const pts = coords.map(([lon, lat]) => [lon * Math.cos(avgLatRad), lat]);

  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const w = maxX - minX || 1;
  const h = maxY - minY || 1;

  const availW = viewW - padding * 2;
  const availH = viewH - padding * 2;
  const scale = Math.min(availW / w, availH / h);
  const scaledW = w * scale;
  const scaledH = h * scale;
  const offX = padding + (availW - scaledW) / 2;
  const offY = padding + (availH - scaledH) / 2;

  return pts.map(([x, y]) => [
    offX + (x - minX) * scale,
    offY + (scaledH - (y - minY) * scale), // flip Y: north (max lat) → top
  ]);
}

function pointDist(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

// Detect corner locations by comparing direction over a small look-ahead
// window (comparing only adjacent points is too noisy on densely-sampled
// curves — real corners show up as a direction change over a short span).
function detectTurns(points, k = 4, angleThresholdDeg = 18, minSpacingPx = 12) {
  const turns = [];
  for (let i = k; i < points.length - k; i++) {
    const p0 = points[i - k], p1 = points[i], p2 = points[i + k];
    const v1 = [p1[0] - p0[0], p1[1] - p0[1]];
    const v2 = [p2[0] - p1[0], p2[1] - p1[1]];
    const a1 = Math.atan2(v1[1], v1[0]);
    const a2 = Math.atan2(v2[1], v2[0]);
    let diff = Math.abs(a2 - a1);
    if (diff > Math.PI) diff = 2 * Math.PI - diff;
    const diffDeg = (diff * 180) / Math.PI;

    if (diffDeg > angleThresholdDeg) {
      const last = turns[turns.length - 1];
      if (!last || pointDist(last, p1) > minSpacingPx) turns.push(p1);
    }
  }
  return turns.slice(0, 26); // keep it readable at small sizes
}

// Up to 2 longest straight-line stretches between turns — a reasonable
// stand-in for "likely DRS zones", since real DRS zones are placed on
// straights and most circuits have 1-3 of them. Not official FIA data.
function estimateDrsZones(turns, points, maxZones = 2) {
  const anchors = turns.length >= 2 ? turns : points;
  const candidates = [];
  for (let i = 0; i < anchors.length - 1; i++) {
    candidates.push({ a: anchors[i], b: anchors[i + 1], dist: pointDist(anchors[i], anchors[i + 1]) });
  }
  candidates.sort((a, b) => b.dist - a.dist);

  const zones = [];
  const minSeparation = 30; // px, avoid marking two overlapping straights
  for (const c of candidates) {
    const mid = [(c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2];
    const tooClose = zones.some((z) => pointDist(z, mid) < minSeparation);
    if (!tooClose) zones.push(mid);
    if (zones.length >= maxZones) break;
  }
  return zones;
}

function pathFromPoints(points) {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
}

function buildEnhancedCircuitSvg(coords, opts = {}) {
  const viewW = opts.viewW || 260;
  const viewH = opts.viewH || 170;
  const points = projectTrackPoints(coords, viewW, viewH);
  const turns = detectTurns(points);
  const drsZones = estimateDrsZones(turns, points);

  // Approximate 3-way "sector" split by point count along the outline —
  // not real FIA sector boundaries, just a visual echo of a timing screen.
  const third = Math.floor(points.length / 3);
  const sector1 = points.slice(0, third + 1);
  const sector2 = points.slice(third, third * 2 + 1);
  const sector3 = points.slice(third * 2, points.length);

  const turnDots = turns
    .map((p, i) => `<circle class="track-turn" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3" data-turn="${i + 1}" />`)
    .join('');

  const drsMarkers = drsZones
    .map((p) => `
      <g class="track-drs" transform="translate(${p[0].toFixed(1)},${p[1].toFixed(1)})">
        <rect x="-10" y="-6.5" width="20" height="13" rx="3" />
        <text x="0" y="3.5" text-anchor="middle">DRS</text>
      </g>`)
    .join('');

  const start = points[0];

  return `
    <svg viewBox="0 0 ${viewW} ${viewH}" xmlns="http://www.w3.org/2000/svg">
      <path class="track-sector track-sector-1" d="${pathFromPoints(sector1)}" />
      <path class="track-sector track-sector-2" d="${pathFromPoints(sector2)}" />
      <path class="track-sector track-sector-3" d="${pathFromPoints(sector3)}" />
      ${turnDots}
      ${drsMarkers}
      <circle class="track-start" cx="${start[0].toFixed(1)}" cy="${start[1].toFixed(1)}" r="4" />
    </svg>`;
}

// Small legend shown beneath every circuit visual, so the approximation
// is always labeled honestly right where it's seen.
function buildCircuitLegendHtml(turnCount) {
  return `
    <div class="circuit-legend">
      <span><i class="legend-dot" style="background:var(--red)"></i>Start/Finish</span>
      <span><i class="legend-dot legend-dot-ring"></i>${turnCount} turns (approx.)</span>
      <span><i class="legend-dot" style="background:var(--red);border-radius:3px;width:14px;height:8px"></i>Est. DRS zone</span>
    </div>`;
}

function trackDifficultyRating(turnCount) {
  if (turnCount >= 18) return { label: 'Highly Technical', cls: 'is-hard', dots: 3 };
  if (turnCount >= 11) return { label: 'Technical', cls: 'is-medium', dots: 2 };
  return { label: 'Flat-Out / Power', cls: 'is-easy', dots: 1 };
}

function buildGenericCircuitIcon(viewW = 260, viewH = 170) {
  return `
    <svg viewBox="0 0 ${viewW} ${viewH}" xmlns="http://www.w3.org/2000/svg">
      <path class="track-sector track-sector-2" d="M40,120 L40,60 Q40,30 70,30 L140,30 Q170,30 170,55
        Q170,80 145,80 L110,80 Q90,80 90,100 Q90,120 115,120 L180,120
        Q205,120 205,95 L205,70" />
      <circle class="track-start" cx="40" cy="90" r="5" />
    </svg>`;
}

async function fetchCircuitGeometry(circuitId) {
  const res = await fetch(`assets/circuits/${circuitId}.json`);
  if (!res.ok) throw new Error('No local track data for this circuit');
  return res.json();
}

async function renderCircuitVisual(circuitId, containerEl, onLoaded) {
  containerEl.innerHTML = '<p class="loading-text">Loading track&hellip;</p>';
  try {
    const geometry = await fetchCircuitGeometry(circuitId);
    const points = projectTrackPoints(geometry.coords);
    const turns = detectTurns(points);
    containerEl.innerHTML = buildEnhancedCircuitSvg(geometry.coords) + buildCircuitLegendHtml(turns.length);
    if (typeof onLoaded === 'function') onLoaded(turns.length);
  } catch (err) {
    containerEl.innerHTML = buildGenericCircuitIcon();
    if (typeof onLoaded === 'function') onLoaded(null);
  }
}

// ---------------- Google Maps link ----------------
function buildMapsUrl(race, lat, lon) {
  if (Number.isFinite(lat) && Number.isFinite(lon)) {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
  }
  const query = encodeURIComponent(`${race.Circuit.circuitName} ${race.Circuit.Location.country}`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}
