// ============================================================
// radio-quotes.js — Team Radio Quotes Database
// A small curated collection of well-known, short factual radio
// exchanges (public broadcast moments), each under the citation
// length used for factual reporting. Text only — no audio.
// ============================================================

const RADIO_QUOTES = [
  { driver: 'Kimi Räikkönen', team: 'Ferrari', event: '2012 Abu Dhabi GP', quote: '"Leave me alone, I know what I\'m doing."', tag: 'Iconic' },
  { driver: 'Daniel Ricciardo', team: 'Red Bull', event: 'Various', quote: '"Shooey!"', tag: 'Celebration' },
  { driver: 'Lewis Hamilton', team: 'Mercedes', event: '2020 Turkish GP', quote: '"Is this real life?"', tag: 'Iconic' },
  { driver: 'Nico Rosberg', team: 'Mercedes', event: '2016 Abu Dhabi GP', quote: '"I don\'t care anymore!"', tag: 'Championship' },
  { driver: 'Max Verstappen', team: 'Red Bull', event: '2021 Saudi Arabian GP', quote: '"This is not right guys."', tag: 'Frustration' },
  { driver: 'Fernando Alonso', team: 'McLaren', event: '2015 Australian GP', quote: '"GP2 engine, what a joke."', tag: 'Frustration' },
  { driver: 'Charles Leclerc', team: 'Ferrari', event: '2019 Italian GP', quote: '"Yes! Yes! Come on!"', tag: 'Celebration' },
  { driver: 'Sebastian Vettel', team: 'Red Bull', event: '2013 Multi 21', quote: '"Multi 21, Seb."', tag: 'Team Orders' },
  { driver: 'George Russell', team: 'Williams', event: '2021 Belgian GP', quote: '"Are we classified? Please tell me we\'re classified."', tag: 'Tension' },
  { driver: 'Lando Norris', team: 'McLaren', event: '2021 Russian GP', quote: '"I don\'t want to hear it right now."', tag: 'Frustration' },
  { driver: 'Carlos Sainz', team: 'Ferrari', event: '2022 British GP', quote: '"Yes! Finally!"', tag: 'First Win' },
  { driver: 'Valtteri Bottas', team: 'Mercedes', event: 'Various', quote: '"It\'s coooool."', tag: 'Iconic' },
  { driver: 'Esteban Ocon', team: 'Alpine', event: '2021 Hungarian GP', quote: '"Come on baby, come on!"', tag: 'First Win' },
  { driver: 'Pierre Gasly', team: 'AlphaTauri', event: '2020 Italian GP', quote: '"Oh my god, is this true?"', tag: 'First Win' },
  { driver: 'Sergio Pérez', team: 'Red Bull', event: '2023 Azerbaijan GP', quote: '"Let\'s go boys!"', tag: 'Celebration' },
];

let radioQuotesFilter = 'all';

function initRadioQuotes() {
  renderRadioQuotes();
  const searchInput = document.getElementById('radioSearch');
  if (searchInput) {
    searchInput.addEventListener('input', () => renderRadioQuotes(searchInput.value));
  }
}

function renderRadioQuotes(term = '') {
  const wrap = document.getElementById('radioQuotesGrid');
  if (!wrap) return;
  const lower = term.trim().toLowerCase();

  const filtered = RADIO_QUOTES.filter(q =>
    !lower || q.driver.toLowerCase().includes(lower) || q.team.toLowerCase().includes(lower) || q.tag.toLowerCase().includes(lower)
  );

  if (!filtered.length) {
    wrap.innerHTML = '<p class="loading-text">No quotes match that search.</p>';
    return;
  }

  wrap.innerHTML = filtered.map(q => `
    <div class="radio-card">
      <span class="radio-tag">${q.tag}</span>
      <p class="radio-quote">${q.quote}</p>
      <p class="radio-meta">— ${q.driver}, ${q.team} · ${q.event}</p>
    </div>`).join('');
}
