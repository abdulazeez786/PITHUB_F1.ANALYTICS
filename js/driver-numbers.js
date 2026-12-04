// ============================================================
// driver-numbers.js — Driver Numbers Explainer
// Static reference content on the story behind each current
// driver's permanent car number. No API — written once.
// ============================================================

const NUMBER_STORIES = {
  1: "Reserved for the reigning World Champion, who may choose #1 instead of their permanent number.",
  4: "Lando Norris has raced with #4 since his karting days — a number he's kept throughout his career.",
  5: "Gabriel Bortoleto's #5 was his karting number as a junior driver in Brazil.",
  6: "Isack Hadjar selected #6 as a free, uncommon low number available to him on F1 debut.",
  10: "Pierre Gasly has raced with #10 since 2017, having used it since his junior categories.",
  11: "#11 has been associated with Sergio Pérez since his junior career and has stuck with him in F1.",
  12: "Kimi Antonelli chose #12 — a fresh number for a new-generation Mercedes driver.",
  14: "Fernando Alonso has used #14 since 2014 — 1+4 reduces to 5, a number with personal meaning to him.",
  16: "Charles Leclerc's #16 comes from his father's karting number and June 16th, a date meaningful to his family.",
  18: "Lance Stroll's #18 marks the year he was born — 1998.",
  23: "Alexander Albon's #23 was chosen as a number with no prior F1 significance, making it distinctly his.",
  27: "#27 was a tribute number Nico Hülkenberg selected referencing Gilles Villeneuve's famous Ferrari #27.",
  30: "Liam Lawson's #30 was his number through Red Bull's junior driver programme.",
  31: "Esteban Ocon has carried #31 since his F1 debut in 2016.",
  43: "Franco Colapinto's #43 is unconventional — he chose it fresh upon his F1 debut in 2024.",
  44: "Lewis Hamilton has used #44 his entire career — it was his karting number as a child.",
  55: "Carlos Sainz's #55 reflects his father's rally car numbers and family racing heritage.",
  63: "George Russell's #63 marks his birth year, 2003 — inverted for style as his signature number.",
  81: "Oscar Piastri's #81 references the year 1981, though he has said it simply looked good to him.",
  87: "Oliver Bearman's #87 references his birth year, 2005, reversed and adjusted — a personal choice on debut.",
};

function initDriverNumbers() {
  loadDriverNumbers();
}

async function loadDriverNumbers() {
  const wrap = document.getElementById('numbersGrid');
  if (!wrap) return;
  try {
    const standings = await PitHubAPI.getDriverStandings();
    wrap.innerHTML = standings.map(d => {
      const num = d.Driver.permanentNumber;
      const color = PitHubAPI.teamColor(d.Constructors[0]?.constructorId);
      const story = NUMBER_STORIES[num] || 'No public story on record for this number yet.';
      return `
        <div class="number-card" style="--team-color:${color}">
          <span class="number-big">${num || '—'}</span>
          <div>
            <p class="number-driver-name">${d.Driver.givenName} ${d.Driver.familyName}</p>
            <p class="number-story">${story}</p>
          </div>
        </div>`;
    }).join('');
  } catch (err) {
    wrap.innerHTML = '<p class="loading-text">Could not load driver numbers. Please refresh.</p>';
    console.error(err);
  }
}
