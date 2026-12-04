// ============================================================
// share-card.js — Feature 09: Shareable Driver Card
// Draws a styled PNG card (name, photo, stats, team color) on
// a <canvas> using the Canvas 2D API and triggers a download.
// No external libraries — pure Canvas.
// ============================================================

function initShareCard() {
  document.getElementById('driverShareBtn').addEventListener('click', generateShareCard);
}

async function generateShareCard() {
  const btn = document.getElementById('driverShareBtn');
  const name = document.getElementById('driverModalName').textContent;
  const subtitle = document.getElementById('driverModalSubtitle').textContent;
  const statsEls = document.querySelectorAll('#driverModalStats .driver-modal-stat');
  const photoEl = document.querySelector('#driverModalPhoto .driver-photo img');
  const teamColor = document.querySelector('#driverModalPhoto .driver-photo')
    ?.style.getPropertyValue('--team-color') || '#9B4DFF';

  btn.textContent = '⏳ Generating…';
  btn.disabled = true;

  try {
    const canvas = document.getElementById('shareCardCanvas');
    const W = 600, H = 340;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = '#0A0D11';
    ctx.fillRect(0, 0, W, H);

    // Team color stripe (left)
    ctx.fillStyle = teamColor;
    ctx.fillRect(0, 0, 8, H);

    // Big faint number in background
    const stats = Array.from(statsEls);
    const carNum = stats.find(s => s.querySelector('label')?.textContent.includes('#'))
      ?.querySelector('span')?.textContent || '';
    if (carNum && carNum !== '—') {
      ctx.font = 'bold 180px Orbitron, monospace';
      ctx.fillStyle = teamColor + '18';
      ctx.textAlign = 'right';
      ctx.fillText(carNum, W - 20, H - 10);
    }

    // Photo (if available and loaded)
    if (photoEl && photoEl.complete && photoEl.naturalWidth > 0) {
      try {
        // Draw circular clipped photo
        ctx.save();
        ctx.beginPath();
        ctx.arc(100, H / 2, 80, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(photoEl, 20, H / 2 - 80, 160, 160);
        ctx.restore();

        // Circle border
        ctx.strokeStyle = teamColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(100, H / 2, 80, 0, Math.PI * 2);
        ctx.stroke();
      } catch (e) { /* cross-origin fallback: skip photo */ }
    }

    // Driver name
    ctx.fillStyle = '#F4F5F2';
    ctx.textAlign = 'left';
    ctx.font = 'bold 36px Orbitron, monospace';
    ctx.fillText(name, 210, 100);

    // Subtitle (team)
    ctx.fillStyle = teamColor;
    ctx.font = '14px Space Mono, monospace';
    ctx.fillText(subtitle.toUpperCase(), 210, 128);

    // Stats grid
    const statItems = stats.map(el => ({
      value: el.querySelector('span')?.textContent || '',
      label: el.querySelector('label')?.textContent || '',
    })).slice(0, 5);

    ctx.fillStyle = '#262E38';
    ctx.fillRect(210, 148, W - 230, 1);

    statItems.forEach((item, i) => {
      const x = 210 + (i % 3) * 120;
      const y = 185 + Math.floor(i / 3) * 70;
      ctx.fillStyle = '#00D26A';
      ctx.font = 'bold 22px Space Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(item.value, x, y);
      ctx.fillStyle = '#8D97A5';
      ctx.font = '10px Space Mono, monospace';
      ctx.fillText(item.label.toUpperCase(), x, y + 18);
    });

    // PitHub watermark
    ctx.fillStyle = '#566072';
    ctx.font = '11px Space Mono, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('PitHub · pithub-f1.netlify.app', W - 16, H - 14);

    // Download
    const link = document.createElement('a');
    link.download = `${name.replace(/\s+/g, '_')}_PitHub.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();

    btn.textContent = '✅ Downloaded!';
    setTimeout(() => { btn.textContent = '📤 Share Card'; btn.disabled = false; }, 2000);
  } catch (err) {
    console.error('Share card error:', err);
    btn.textContent = '📤 Share Card';
    btn.disabled = false;
  }
}
