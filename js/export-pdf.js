// ============================================================
// export-pdf.js — Export Standings as PDF
// Uses the browser's native print dialog (Save as PDF) rather
// than a heavy client-side PDF library — smaller, more reliable,
// and produces a genuinely clean document via print CSS.
// ============================================================

function initExportPdf() {
  const btn = document.getElementById('exportPdfBtn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    document.body.classList.add('is-printing-standings');
    window.print();
    setTimeout(() => document.body.classList.remove('is-printing-standings'), 1000);
  });
}
