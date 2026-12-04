// ============================================================
// on-this-day.js — "F1 Flashback" Home Widget
// A rotating historical fact. True date-matching would need a
// full race-by-race archive we don't have bundled, so this
// deterministically rotates through a curated list based on the
// day of year — always shows something, framed honestly as a
// flashback rather than claiming an exact "on this day" match.
// ============================================================

const F1_FLASHBACKS = [
  "Michael Schumacher won his first F1 World Championship with Benetton in 1994.",
  "Ayrton Senna won a record 6 consecutive Monaco Grands Prix between 1989 and 1993.",
  "Lewis Hamilton became F1's youngest World Champion at the time, aged 23, in 2008.",
  "The 1950 British Grand Prix at Silverstone was the first-ever round of the F1 World Championship.",
  "Max Verstappen became F1's youngest ever race winner at the 2016 Spanish Grand Prix, aged 18.",
  "Niki Lauda returned to racing just 6 weeks after his near-fatal 1976 Nürburgring crash.",
  "The Monaco Grand Prix has been run on the same street circuit since 1929.",
  "Juan Manuel Fangio won 5 World Championships across 4 different teams.",
  "The 2021 Abu Dhabi Grand Prix decided the closest championship battle in modern F1 history.",
  "Ferrari is the only team to have competed in every F1 season since 1950.",
  "Sebastian Vettel won 4 consecutive World Championships with Red Bull from 2010-2013.",
  "The DRS (Drag Reduction System) was introduced to F1 in the 2011 season.",
  "Nigel Mansell won the 1992 World Championship with a then-record 9 wins in a season.",
  "The safety car was first used in F1 at the 1973 Canadian Grand Prix.",
  "Jim Clark won the 1963 championship winning 7 out of 10 races that season.",
  "The V6 turbo-hybrid power unit era began in F1 in the 2014 season.",
  "Kimi Räikkönen won the 2007 World Championship by just one point.",
  "The first female driver to start an F1 race was Maria Teresa de Filippis in 1958.",
  "Monza's high-speed layout has earned it the nickname 'The Temple of Speed'.",
  "The Sprint race format was first introduced at the 2021 British Grand Prix.",
];

function initOnThisDay() {
  const wrap = document.getElementById('onThisDayWidget');
  if (!wrap) return;
  const dayOfYear = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  const fact = F1_FLASHBACKS[dayOfYear % F1_FLASHBACKS.length];

  wrap.innerHTML = `
    <div class="flashback-card">
      <span class="flashback-icon">🏁</span>
      <div>
        <p class="flashback-label">F1 Flashback</p>
        <p class="flashback-text">${fact}</p>
      </div>
    </div>`;
}
