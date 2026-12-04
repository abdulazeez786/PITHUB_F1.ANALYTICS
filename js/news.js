// ============================================================
// news.js — F1 News Feed
// Fetches headlines via RSS-to-JSON proxy. Each card gets a
// generated editorial thumbnail (gradient + publication initial)
// since article images are copyrighted and can't be embedded.
// ============================================================

const NEWS_SOURCES = [
  { name: 'Autosport',    color: '#E10600', url: 'https://www.autosport.com/rss/f1/news/' },
  { name: 'RaceFans',     color: '#3671C6', url: 'https://www.racefans.net/feed/' },
  { name: 'Motorsport',   color: '#FF8000', url: 'https://www.motorsport.com/rss/f1/news/' },
  { name: 'GPblog',       color: '#9B4DFF', url: 'https://www.gpblog.com/en/rss.xml' },
  { name: 'The Race',     color: '#00D26A', url: 'https://the-race.com/feed/' },
];

const RSS_PROXY = 'https://api.rss2json.com/v1/api.json?rss_url=';

function initNews() {
  loadNews();
}

async function loadNews() {
  const grid = document.getElementById('newsGrid');
  grid.innerHTML = buildNewsSkeletons();

  let articles = [];

  for (const source of NEWS_SOURCES) {
    try {
      const res = await fetch(`${RSS_PROXY}${encodeURIComponent(source.url)}&count=6`);
      const data = await res.json();
      if (data.status === 'ok' && data.items?.length) {
        const items = data.items.slice(0, 6).map(item => ({
          title: item.title?.trim() || 'Untitled',
          link: item.link,
          pubDate: item.pubDate,
          description: stripHtml(item.description || item.content || '').slice(0, 140).trim() + '…',
          source: source.name,
          color: source.color,
        }));
        articles.push(...items);
        if (articles.length >= 12) break;
      }
    } catch { continue; }
  }

  if (!articles.length) {
    document.getElementById('newsFeatured').innerHTML = '';
    renderNewsFallback(grid);
    return;
  }

  // Sort newest first
  articles.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
  articles = articles.slice(0, 13);

  const [featured, ...highlightCandidates] = articles;
  const highlights = highlightCandidates.slice(0, 3);
  const rest = highlightCandidates.slice(3);

  renderFeaturedArticle(featured);
  renderHighlightsStrip(highlights);
  renderNewsGrid(rest);
}

// ---------------- Featured hero (big image-heading treatment) ----------------
function renderFeaturedArticle(article) {
  const wrap = document.getElementById('newsFeatured');
  if (!article) { wrap.innerHTML = ''; return; }

  const date = article.pubDate
    ? new Date(article.pubDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
    : '';
  const pattern = generateCardPattern(0, article.color);

  wrap.innerHTML = `
    <a class="news-featured" href="${article.link}" target="_blank" rel="noopener">
      <div class="news-featured-media" style="background:${pattern.bg}">
        ${pattern.svg}
        <div class="news-featured-tag">🔥 Top Story</div>
      </div>
      <div class="news-featured-body">
        <p class="news-source">${article.source} · ${date}</p>
        <h2 class="news-featured-title">${article.title}</h2>
        <p class="news-desc">${article.description}</p>
        <span class="news-read-more">Read full article →</span>
      </div>
    </a>`;
}

// ---------------- Highlights strip (compact image-heading cards) ----------------
function renderHighlightsStrip(items) {
  const wrap = document.getElementById('newsFeatured');
  if (!items.length) return;

  const html = `
    <p class="section-eyebrow" style="margin:24px 0 12px">More Highlights</p>
    <div class="news-highlights-strip">
      ${items.map((article, i) => {
        const pattern = generateCardPattern(i + 1, article.color);
        return `
          <a class="news-highlight-card" href="${article.link}" target="_blank" rel="noopener">
            <div class="news-highlight-media" style="background:${pattern.bg}">
              ${pattern.svg}
            </div>
            <div class="news-highlight-body">
              <p class="news-source">${article.source}</p>
              <h4 class="news-highlight-title">${article.title}</h4>
            </div>
          </a>`;
      }).join('')}
    </div>`;
  wrap.insertAdjacentHTML('beforeend', html);
}

// ---------------- Remaining grid ----------------
function renderNewsGrid(articles) {
  const grid = document.getElementById('newsGrid');
  if (!articles.length) { grid.innerHTML = ''; return; }

  grid.innerHTML = articles.map((article, i) => {
    const date = article.pubDate
      ? new Date(article.pubDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
      : '';
    const initial = article.source[0];
    const pattern = generateCardPattern(i, article.color);

    return `
      <a class="news-card" href="${article.link}" target="_blank" rel="noopener">
        <div class="news-thumb-generated" style="background:${pattern.bg}">
          ${pattern.svg}
          <div class="news-thumb-badge" style="background:${article.color}">${initial}</div>
          <div class="news-thumb-source">${article.source}</div>
        </div>
        <div class="news-body">
          <p class="news-source">${article.source} · ${date}</p>
          <h3 class="news-title">${article.title}</h3>
          <p class="news-desc">${article.description}</p>
          <span class="news-read-more">Read full article →</span>
        </div>
      </a>`;
  }).join('');
}

// Generate unique decorative SVG pattern per card
function generateCardPattern(index, color) {
  const patterns = [
    // Diagonal lines
    `<svg viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
      ${[0,1,2,3,4,5,6].map(i=>`<line x1="${i*40-40}" y1="0" x2="${i*40+40}" y2="120" stroke="${color}" stroke-width="1.5" opacity="0.25"/>`).join('')}
      <circle cx="160" cy="20" r="50" fill="${color}" opacity="0.08"/>
    </svg>`,
    // Hexagon grid
    `<svg viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
      ${[0,1,2].map(r=>[0,1,2,3].map(c=>`<polygon points="${c*55+(r%2)*27},${r*35+5} ${c*55+(r%2)*27+22},${r*35+5} ${c*55+(r%2)*27+27},${r*35+18} ${c*55+(r%2)*27+22},${r*35+32} ${c*55+(r%2)*27},${r*35+32} ${c*55+(r%2)*27-5},${r*35+18}" fill="none" stroke="${color}" stroke-width="1" opacity="0.2"/>`).join('')).join('')}
    </svg>`,
    // Concentric circles
    `<svg viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
      ${[60,80,100,120].map(r=>`<circle cx="200" cy="0" r="${r}" fill="none" stroke="${color}" stroke-width="1.5" opacity="0.2"/>`).join('')}
      <rect x="0" y="80" width="200" height="40" fill="${color}" opacity="0.08"/>
    </svg>`,
    // Speed lines
    `<svg viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
      ${[10,25,40,55,70,85,100,115].map(y=>`<line x1="0" y1="${y}" x2="${80+Math.random()*60}" y2="${y}" stroke="${color}" stroke-width="${y%30===10?2:1}" opacity="${y%30===10?0.35:0.15}"/>`).join('')}
      <polygon points="150,60 200,40 200,80" fill="${color}" opacity="0.12"/>
    </svg>`,
  ];

  const bgs = [
    `linear-gradient(135deg, #0F1318 0%, #1A0A0A 100%)`,
    `linear-gradient(135deg, #0A0D1A 0%, #0A1A0D 100%)`,
    `linear-gradient(135deg, #0D0A1A 0%, #1A0D0A 100%)`,
    `linear-gradient(135deg, #0A1018 0%, #180A10 100%)`,
  ];

  return {
    bg: bgs[index % bgs.length],
    svg: patterns[index % patterns.length],
  };
}

function stripHtml(html) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function buildNewsSkeletons() {
  return Array(6).fill(0).map(() => `
    <div class="news-card news-skeleton">
      <div class="news-thumb-generated skeleton-thumb"></div>
      <div class="news-body">
        <div class="skeleton-line short"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line medium"></div>
      </div>
    </div>`).join('');
}

function renderNewsFallback(grid) {
  grid.innerHTML = `
    <div class="news-fallback">
      <p class="section-eyebrow" style="margin-bottom:16px">Latest F1 News — Visit Directly</p>
      ${NEWS_SOURCES.map(s => `
        <a class="news-fallback-link" href="${s.url.split('/rss')[0].split('/feed')[0]}" target="_blank" rel="noopener" style="--src-color:${s.color}">
          <span class="news-fallback-dot" style="background:${s.color}"></span>
          <span>${s.name}</span>
          <span class="news-fallback-arrow">→</span>
        </a>`).join('')}
      <a class="news-fallback-link" href="https://www.motorsport.com/f1/news/" target="_blank" rel="noopener" style="--src-color:#FF8000">
        <span class="news-fallback-dot" style="background:#FF8000"></span>
        <span>Motorsport.com F1</span>
        <span class="news-fallback-arrow">→</span>
      </a>
    </div>`;
}
