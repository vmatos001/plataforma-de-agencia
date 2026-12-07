function escapeCsvCell(value = '') {
  const str = String(value ?? '').replace(/\r?\n/g, ' ').trim();
  if (/[",;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeHtml(value = '') {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatActionLabel(action) {
  if (action === 'copy_and_open') return 'Copió y abrió Google';
  if (action === 'direct_google') return 'Fue directo a Google';
  return 'Solo encuesta';
}

function formatSourceLabel(source) {
  const map = {
    qr: 'Código QR',
    whatsapp: 'WhatsApp',
    web_popup: 'Pop-up Web',
    web_embed: 'Web',
    direct: 'Enlace directo'
  };
  return map[source] || source || 'Directo';
}

export function computeReviewsReportMetrics(submissions = []) {
  const total = submissions.length;
  const rated = submissions.filter((s) => Number.isFinite(Number(s.rating)) && Number(s.rating) > 0);
  const avgRating =
    rated.length > 0
      ? Number((rated.reduce((acc, s) => acc + Number(s.rating), 0) / rated.length).toFixed(2))
      : null;
  const improvements = submissions.filter((s) => Boolean(String(s.internalImprovement || '').trim()));
  const googleClicks = submissions.filter(
    (s) => s.clickedAction === 'copy_and_open' || s.clickedAction === 'direct_google'
  ).length;
  const conversionRate = total > 0 ? Math.round((googleClicks / total) * 100) : 0;

  const bySource = {};
  for (const s of submissions) {
    const key = formatSourceLabel(s.source);
    bySource[key] = (bySource[key] || 0) + 1;
  }

  return {
    total,
    ratedCount: rated.length,
    avgRating,
    improvementsCount: improvements.length,
    improvements,
    googleClicks,
    conversionRate,
    bySource
  };
}

function triggerFileDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildFileSlug(businessName, daysLabel) {
  const cleanName = String(businessName || 'todos')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const dateStr = new Date().toISOString().slice(0, 10);
  return `reporte-calidad-${cleanName}-${daysLabel}-${dateStr}`;
}

export function exportReviewsReportExcelCsv({ submissions, businessName, days }) {
  const headers = [
    'Fecha',
    'Negocio',
    'Origen',
    'Calificación',
    'Lo que más gustó',
    'Sugerencia interna (Privada)',
    'Atención del equipo',
    'Tiempo de respuesta',
    'Borrador IA',
    'Acción Google'
  ];

  const rows = submissions.map((s) => [
    s.createdAt ? new Date(s.createdAt).toLocaleString() : '',
    s.businessName || '',
    formatSourceLabel(s.source),
    s.rating || '',
    s.publicAnswers?.liked_most || '',
    s.internalImprovement || '',
    s.publicAnswers?.staff_service || '',
    s.publicAnswers?.wait_time || '',
    s.generatedReview || '',
    formatActionLabel(s.clickedAction)
  ]);

  const csvLines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(','));
  const csvWithBom = `\uFEFF${csvLines.join('\r\n')}`;
  const daysLabel = days ? `${days}d` : 'historico';
  triggerFileDownload(csvWithBom, `${buildFileSlug(businessName, daysLabel)}.csv`, 'text/csv;charset=utf-8;');
}

export function exportReviewsReportMarkdown({ submissions, businessName, days }) {
  const m = computeReviewsReportMetrics(submissions);
  const periodLabel = days ? `Últimos ${days} días` : 'Todo el histórico';
  const generatedAt = new Date().toLocaleString();

  const lines = [
    `# Reporte de Calidad y Feedback Interno — ${businessName || 'Todos los clientes'}`,
    '',
    `- **Período:** ${periodLabel}`,
    `- **Fecha de emisión:** ${generatedAt}`,
    `- **Encuestas recibidas:** ${m.total}`,
    `- **Calificación promedio:** ${m.avgRating !== null ? `${m.avgRating} / 5 (${m.ratedCount} valoraciones)` : 'Sin calificaciones'}`,
    `- **Clics a Google Maps:** ${m.googleClicks} (${m.conversionRate}%)`,
    `- **Sugerencias privadas de mejora:** ${m.improvementsCount}`,
    ''
  ];

  const sourceEntries = Object.entries(m.bySource);
  if (sourceEntries.length > 0) {
    lines.push('## Distribución por canal', '');
    for (const [label, count] of sourceEntries) {
      lines.push(`- **${label}:** ${count}`);
    }
    lines.push('');
  }

  lines.push('## Sugerencias privadas de mejora (Accionables)', '');
  if (m.improvements.length === 0) {
    lines.push('_No se registraron sugerencias internas en este período._', '');
  } else {
    m.improvements.forEach((s, idx) => {
      const dateTxt = s.createdAt ? new Date(s.createdAt).toLocaleDateString() : '';
      const ratingTxt = s.rating ? `${s.rating}★` : 'Sin estrellas';
      lines.push(`${idx + 1}. **[${s.businessName} · ${ratingTxt} · ${dateTxt}]** ${s.internalImprovement}`);
    });
    lines.push('');
  }

  lines.push('## Detalle de encuestas', '');
  if (submissions.length === 0) {
    lines.push('_Sin registros en este período._');
  } else {
    lines.push('| Fecha | Negocio | Canal | Estrellas | Comentario destacado | Acción |');
    lines.push('|---|---|---|---:|---|---|');
    for (const s of submissions) {
      const dateTxt = s.createdAt ? new Date(s.createdAt).toLocaleDateString() : '';
      const highlight = (s.publicAnswers?.liked_most || s.generatedReview || '—')
        .replace(/\|/g, '/')
        .replace(/\r?\n/g, ' ')
        .slice(0, 120);
      lines.push(
        `| ${dateTxt} | ${s.businessName || ''} | ${formatSourceLabel(s.source)} | ${s.rating || '—'} | ${highlight} | ${formatActionLabel(s.clickedAction)} |`
      );
    }
  }

  const daysLabel = days ? `${days}d` : 'historico';
  triggerFileDownload(
    lines.join('\n'),
    `${buildFileSlug(businessName, daysLabel)}.md`,
    'text/markdown;charset=utf-8;'
  );
}

export function exportReviewsReportPdf({ submissions, businessName, days }) {
  const m = computeReviewsReportMetrics(submissions);
  const periodLabel = days ? `Últimos ${days} días` : 'Todo el histórico';
  const generatedAt = new Date().toLocaleString();
  const title = `Reporte de Calidad — ${businessName || 'Todos los clientes'}`;

  const improvementsHtml =
    m.improvements.length === 0
      ? '<p class="muted">No se registraron sugerencias privadas en este período.</p>'
      : `<ul>${m.improvements
          .map(
            (s) =>
              `<li><strong>${escapeHtml(s.businessName)}</strong> (${s.rating ? `${s.rating}★` : 'Sin estrellas'} · ${
                s.createdAt ? escapeHtml(new Date(s.createdAt).toLocaleDateString()) : ''
              }): ${escapeHtml(s.internalImprovement)}</li>`
          )
          .join('')}</ul>`;

  const rowsHtml =
    submissions.length === 0
      ? '<tr><td colspan="6" class="muted">Sin registros en este período.</td></tr>'
      : submissions
          .map(
            (s) => `<tr>
              <td>${s.createdAt ? escapeHtml(new Date(s.createdAt).toLocaleDateString()) : ''}</td>
              <td>${escapeHtml(s.businessName || '')}</td>
              <td>${escapeHtml(formatSourceLabel(s.source))}</td>
              <td class="num">${s.rating ? `${s.rating}★` : '—'}</td>
              <td>${escapeHtml(s.publicAnswers?.liked_most || s.generatedReview || '—')}</td>
              <td>${escapeHtml(formatActionLabel(s.clickedAction))}</td>
            </tr>`
          )
          .join('');

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 28px; line-height: 1.45; }
    header { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-end; }
    h1 { margin: 0; font-size: 20px; }
    .meta { font-size: 12px; color: #475569; margin-top: 4px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px; }
    .kpi { border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; background: #f8fafc; }
    .kpi .lbl { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: .03em; }
    .kpi .val { font-size: 20px; font-weight: 700; margin-top: 4px; }
    h2 { font-size: 14px; margin: 18px 0 8px; color: #0f172a; border-left: 3px solid #2563eb; padding-left: 8px; }
    ul { margin: 6px 0 14px; padding-left: 18px; font-size: 12px; }
    li { margin-bottom: 6px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 6px; }
    th, td { border: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #f1f5f9; font-weight: 600; }
    td.num { text-align: center; white-space: nowrap; }
    .muted { color: #64748b; font-style: italic; font-size: 12px; }
    footer { margin-top: 24px; font-size: 10px; color: #94a3b8; text-align: center; }
    @media print { body { margin: 12mm; } }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>${escapeHtml(title)}</h1>
      <div class="meta">Período: ${escapeHtml(periodLabel)} · Emitido: ${escapeHtml(generatedAt)}</div>
    </div>
    <div class="meta"><strong>Goglite Reviews</strong></div>
  </header>

  <section class="kpis">
    <div class="kpi"><div class="lbl">Encuestas</div><div class="val">${m.total}</div></div>
    <div class="kpi"><div class="lbl">Promedio</div><div class="val">${m.avgRating !== null ? `${m.avgRating} ★` : '—'}</div></div>
    <div class="kpi"><div class="lbl">Clics a Google</div><div class="val">${m.googleClicks} (${m.conversionRate}%)</div></div>
    <div class="kpi"><div class="lbl">Feedback interno</div><div class="val">${m.improvementsCount}</div></div>
  </section>

  <h2>Sugerencias privadas de mejora</h2>
  ${improvementsHtml}

  <h2>Detalle de encuestas recibidas</h2>
  <table>
    <thead>
      <tr>
        <th>Fecha</th>
        <th>Negocio</th>
        <th>Canal</th>
        <th>Estrellas</th>
        <th>Lo que más gustó / Borrador</th>
        <th>Acción</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>

  <footer>Generado con Goglite Reviews · Reporte de calidad y mejora continua</footer>
  <script>window.onload = function () { setTimeout(function () { window.print(); }, 250); };</script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=960,height=760');
  if (!win) {
    alert('Permite las ventanas emergentes para abrir el reporte PDF imprimible.');
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}
