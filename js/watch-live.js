// ============================================================
// watch-live.js — Watch Live Feature
// A directory of official, legal F1 viewing options organised
// by region + type (live stream, free highlights, VOD).
// No piracy — all links go to legitimate broadcaster pages.
// ============================================================

const WATCH_SOURCES = [
  // ---- Official ----
  {
    category: '🏎️ Official F1',
    sources: [
      {
        name: 'F1 TV Pro',
        desc: 'Official F1 subscription — live races, onboards, team radio, driver tracker. Available in most countries.',
        url: 'https://f1tv.formula1.com',
        badge: 'OFFICIAL',
        badgeColor: '#E10600',
        type: 'Subscription',
        free: false,
      },
      {
        name: 'F1 YouTube Channel',
        desc: 'Free race highlights, onboard laps, full press conferences and archive content. Updated after every race.',
        url: 'https://www.youtube.com/@Formula1',
        badge: 'FREE',
        badgeColor: '#00D26A',
        type: 'Highlights',
        free: true,
      },
    ],
  },
  // ---- Free / FTA by region ----
  {
    category: '📡 Free-to-Air Broadcasters',
    sources: [
      {
        name: 'Channel 4 (UK)',
        desc: 'Free live race coverage in the UK — selected races broadcast live, all races available on demand.',
        url: 'https://www.channel4.com/sport/formula-1',
        badge: 'FREE · UK',
        badgeColor: '#00D26A',
        type: 'Live + VOD',
        free: true,
      },
      {
        name: 'ServusTV (Austria/Germany)',
        desc: 'Free German-language F1 coverage including live races and qualifying sessions.',
        url: 'https://www.servustv.com/sport/formel-1/',
        badge: 'FREE · AT/DE',
        badgeColor: '#00D26A',
        type: 'Live',
        free: true,
      },
      {
        name: 'ORF (Austria)',
        desc: 'Austrian public broadcaster with free F1 coverage including races and qualifying.',
        url: 'https://sport.orf.at/formel1/',
        badge: 'FREE · AT',
        badgeColor: '#00D26A',
        type: 'Live',
        free: true,
      },
      {
        name: 'SRF (Switzerland)',
        desc: 'Swiss public TV with German-language F1 race and qualifying coverage.',
        url: 'https://www.srf.ch/sport/formel-1',
        badge: 'FREE · CH',
        badgeColor: '#00D26A',
        type: 'Live',
        free: true,
      },
      {
        name: 'RTL (Germany/Luxembourg)',
        desc: 'Selected race coverage in German — check schedule for live race availability.',
        url: 'https://www.rtl.de/sport/formel-1/',
        badge: 'FREE · DE',
        badgeColor: '#00D26A',
        type: 'Live',
        free: true,
      },
    ],
  },
  // ---- Paid / Regional ----
  {
    category: '📺 Paid Broadcasters',
    sources: [
      {
        name: 'Sky Sports F1 (UK/Ireland)',
        desc: 'Every session live including practice, qualifying, Sprint and race. Sky Go / Now TV streaming.',
        url: 'https://www.skysports.com/f1',
        badge: 'UK/IRL',
        badgeColor: '#9B4DFF',
        type: 'Subscription',
        free: false,
      },
      {
        name: 'ESPN / ABC (USA)',
        desc: 'US broadcast rights holder — live races on ESPN, ESPN2, and ABC with Spanish on ESPN Deportes.',
        url: 'https://www.espn.com/f1/',
        badge: 'USA',
        badgeColor: '#9B4DFF',
        type: 'Cable / Streaming',
        free: false,
      },
      {
        name: 'TSN / RDS (Canada)',
        desc: 'Canadian rights holder. TSN for English coverage, RDS for French. Available via cable and streaming.',
        url: 'https://www.tsn.ca/formula-1',
        badge: 'CANADA',
        badgeColor: '#9B4DFF',
        type: 'Subscription',
        free: false,
      },
      {
        name: 'Foxtel / Fox Sports (Australia)',
        desc: 'Every session live in Australia via Foxtel and Kayo Sports streaming.',
        url: 'https://kayosports.com.au/sports/f1',
        badge: 'AUS',
        badgeColor: '#9B4DFF',
        type: 'Subscription',
        free: false,
      },
      {
        name: 'Star Sports (India)',
        desc: 'Live F1 coverage in India via Star Sports network and Disney+ Hotstar streaming.',
        url: 'https://www.hotstar.com/sports/formula-1',
        badge: 'INDIA',
        badgeColor: '#9B4DFF',
        type: 'Subscription',
        free: false,
      },
      {
        name: 'DAZN (Multiple regions)',
        desc: 'Streaming rights in multiple countries including Germany, Italy, Spain, Japan and more.',
        url: 'https://www.dazn.com',
        badge: 'MULTI',
        badgeColor: '#9B4DFF',
        type: 'Subscription',
        free: false,
      },
    ],
  },
  // ---- Archive / Catch-up ----
  {
    category: '🎬 Full Race Archives (Official)',
    sources: [
      {
        name: 'F1 TV Pro — Race Vault',
        desc: 'Complete archive of every F1 race since 1981, available on F1 TV subscription. Watch any classic race on demand.',
        url: 'https://f1tv.formula1.com',
        badge: 'ARCHIVE',
        badgeColor: '#FFD400',
        type: 'Subscription VOD',
        free: false,
      },
      {
        name: 'F1 YouTube — Classic Races',
        desc: 'A growing collection of full classic races uploaded free — search "F1 Full Race" on YouTube.',
        url: 'https://www.youtube.com/results?search_query=F1+full+race+official',
        badge: 'FREE',
        badgeColor: '#00D26A',
        type: 'Free VOD',
        free: true,
      },
    ],
  },
];

function initWatchLive() {
  renderWatchLive();
}

function renderWatchLive() {
  const container = document.getElementById('watchLiveContainer');
  if (!container) return;

  container.innerHTML = WATCH_SOURCES.map(group => `
    <div class="watch-group">
      <h3 class="watch-group-title">${group.category}</h3>
      <div class="watch-grid">
        ${group.sources.map(s => buildWatchCard(s)).join('')}
      </div>
    </div>
  `).join('');
}

function buildWatchCard(s) {
  const initial = s.name[0];
  const colorHex = s.badgeColor;

  return `
    <a class="watch-card" href="${s.url}" target="_blank" rel="noopener">
      <div class="watch-card-icon" style="background:linear-gradient(135deg,${colorHex}33,${colorHex}11);border-color:${colorHex}44">
        <span style="color:${colorHex};font-size:28px;font-weight:800;font-family:var(--font-display)">${initial}</span>
      </div>
      <div class="watch-card-body">
        <div class="watch-card-top">
          <h4 class="watch-card-name">${s.name}</h4>
          <span class="watch-badge" style="background:${colorHex}22;color:${colorHex};border-color:${colorHex}44">${s.badge}</span>
        </div>
        <p class="watch-card-desc">${s.desc}</p>
        <div class="watch-card-footer">
          <span class="watch-type">${s.type}</span>
          <span class="watch-cta" style="color:${colorHex}">${s.free ? '▶ Watch Free' : '▶ Visit Site'} →</span>
        </div>
      </div>
    </a>`;
}
