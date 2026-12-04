// ============================================================
// search.js — Feature 07: Global Search
// Client-side instant search across drivers, circuits and races.
// Keyboard shortcut "/" opens the search bar.
// All data comes from already-loaded in-memory caches — no
// extra API calls needed.
// ============================================================

let searchIndex = []; // populated after data loads

function initSearch() {
  const btn = document.getElementById('searchToggleBtn');
  const wrap = document.getElementById('globalSearchWrap');
  const input = document.getElementById('globalSearchInput');
  const results = document.getElementById('globalSearchResults');

  btn.addEventListener('click', () => toggleSearch(wrap, input));

  // "/" keyboard shortcut
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== input) {
      e.preventDefault();
      toggleSearch(wrap, input, true);
    }
    if (e.key === 'Escape') {
      wrap.classList.remove('is-open');
      results.innerHTML = '';
    }
  });

  input.addEventListener('input', () => runSearch(input.value.trim(), results));

  // close on click outside
  document.addEventListener('click', (e) => {
    if (!wrap.contains(e.target) && e.target !== btn) {
      wrap.classList.remove('is-open');
    }
  });
}

function toggleSearch(wrap, input, forceOpen = false) {
  const isOpen = wrap.classList.contains('is-open');
  if (forceOpen || !isOpen) {
    wrap.classList.add('is-open');
    input.focus();
  } else {
    wrap.classList.remove('is-open');
  }
}

// Called by other modules once their data loads to add items to the index
function addToSearchIndex(items) {
  searchIndex.push(...items);
}

function runSearch(term, resultsEl) {
  if (!term || term.length < 2) { resultsEl.innerHTML = ''; return; }
  const lower = term.toLowerCase();
  const hits = searchIndex
    .filter((item) => item.label.toLowerCase().includes(lower))
    .slice(0, 8);

  if (!hits.length) {
    resultsEl.innerHTML = '<p class="search-no-results">No results found</p>';
    return;
  }

  resultsEl.innerHTML = hits
    .map((item) => `
      <div class="search-result" data-action="${item.action}" data-value="${item.value || ''}">
        <span class="search-result-type">${item.type}</span>
        <span class="search-result-label">${highlightMatch(item.label, term)}</span>
      </div>`)
    .join('');

  resultsEl.querySelectorAll('.search-result').forEach((el) => {
    el.addEventListener('click', () => {
      const action = el.dataset.action;
      const value = el.dataset.value;
      document.getElementById('globalSearchWrap').classList.remove('is-open');
      document.getElementById('globalSearchInput').value = '';
      resultsEl.innerHTML = '';

      if (action === 'nav') {
        location.hash = `#${value}`;
      } else if (action === 'driver') {
        location.hash = '#standings';
        setTimeout(() => {
          const row = document.querySelector(`[data-driver-id="${value}"]`);
          if (row) row.click();
        }, 400);
      }
    });
  });
}

function highlightMatch(label, term) {
  const idx = label.toLowerCase().indexOf(term.toLowerCase());
  if (idx === -1) return label;
  return `${label.slice(0, idx)}<mark>${label.slice(idx, idx + term.length)}</mark>${label.slice(idx + term.length)}`;
}
