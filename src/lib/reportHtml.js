/**
 * Generate a self-contained HTML audit report from a lead object.
 * Used client-side to create a blob URL for "View Full Report".
 */

export function generateReportHtml(lead) {
  const gradeClass = ['A', 'B'].includes(lead.grade) ? 'good' : lead.grade === 'C' ? 'mid' : 'bad';
  const gradeColor = gradeClass === 'good' ? '#10B981' : gradeClass === 'mid' ? '#F59E0B' : '#EF4444';
  const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const pillarLabels = { identity: 'Identity', contact: 'Contact', links: 'Links & Navigation', design: 'Design & UX' };

  const scoreBarHtml = Object.entries(pillarLabels).map(([key, label]) => {
    const score = lead.pillar_scores?.[key] ?? 0;
    const pct = Math.round((score / 25) * 100);
    const color = score >= 20 ? '#10B981' : score >= 12 ? '#F59E0B' : '#EF4444';
    return `
      <div style="margin-bottom:16px;">
        <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
          <span style="font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;color:#6B7280;">${label}</span>
          <span style="font-weight:600;font-size:14px;">${score}/25</span>
        </div>
        <div style="height:8px;background:#E5E7EB;border-radius:4px;">
          <div style="height:8px;width:${pct}%;background:${color};border-radius:4px;"></div>
        </div>
      </div>`;
  }).join('');

  const topIssuesHtml = (lead.top_issues || []).map(issue =>
    `<div style="padding:8px 0;border-bottom:1px solid #F3F4F6;font-size:15px;display:flex;gap:8px;">
      <span style="color:#EF4444;flex-shrink:0;">•</span><span>${issue}</span>
    </div>`
  ).join('');

  const pillarCardsHtml = Object.entries(pillarLabels).map(([key, label]) => {
    const score = lead.pillar_scores?.[key] ?? 0;
    const findings = lead.pillar_findings?.[key] || [];
    const findingsHtml = findings.map(f => {
      const finding = typeof f === 'string' ? { text: f, pass: false } : f;
      return `<div style="padding:6px 0;font-size:14px;display:flex;gap:8px;">
        <span style="flex-shrink:0;color:${finding.pass ? '#10B981' : '#EF4444'}">${finding.pass ? '✓' : '✗'}</span>
        <span style="color:#374151;">${finding.text}</span>
      </div>`;
    }).join('');
    return `<div style="background:#fff;border-radius:12px;padding:24px;margin-bottom:16px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
        <p style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;color:#6B7280;margin-bottom:12px;">${label} — ${score}/25</p>
        ${findingsHtml}
      </div>`;
  }).join('');

  const recsHtml = (lead.recommendations || []).map((rec, i) =>
    `<div style="padding:10px 0;border-bottom:1px solid #F3F4F6;font-size:14px;display:flex;gap:10px;">
      <span style="color:#3B82F6;font-weight:600;flex-shrink:0;">${i + 1}.</span><span>${rec}</span>
    </div>`
  ).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Website Audit — ${lead.domain}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    *{margin:0;padding:0;box-sizing:border-box;}
    body{font-family:'Inter',sans-serif;background:#FAFAFA;color:#1A1A1A;padding:24px 16px;}
    .container{max-width:680px;margin:0 auto;}
    .card{background:#fff;border-radius:12px;padding:24px;margin-bottom:16px;box-shadow:0 1px 3px rgba(0,0,0,0.08);}
    .footer{text-align:center;color:#9CA3AF;font-size:13px;padding:24px 0;}
    .preview-btn{display:inline-block;margin-top:20px;padding:14px 28px;background:#7C3AED;color:#fff;border-radius:10px;font-weight:600;font-size:15px;text-decoration:none;box-shadow:0 4px 14px rgba(124,58,237,0.3);}
    .preview-btn:hover{opacity:0.9;}
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <h1 style="font-size:22px;font-weight:700;margin-bottom:4px;">Website Audit Report</h1>
      <p style="color:#6B7280;font-size:14px;">${lead.domain} · ${date}</p>
      <div style="text-align:center;margin:28px 0 8px;">
        <div style="font-size:80px;font-weight:700;color:${gradeColor};line-height:1;">${lead.grade}</div>
        <p style="font-size:22px;font-weight:600;margin-top:8px;">${lead.total_score} / 100</p>
        <p style="color:#6B7280;font-size:14px;margin-top:4px;">${lead.business_name}</p>
      </div>
    </div>
    <div class="card">
      <p style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;color:#6B7280;margin-bottom:20px;">Score Overview</p>
      ${scoreBarHtml}
    </div>
    <div class="card">
      <p style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;color:#6B7280;margin-bottom:12px;">Top Issues</p>
      ${topIssuesHtml}
    </div>
    ${pillarCardsHtml}
    <div class="card">
      <p style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;color:#6B7280;margin-bottom:12px;">Recommendations</p>
      ${recsHtml}
    </div>
    <div class="card" style="text-align:center;">
      <p style="font-size:16px;font-weight:600;margin-bottom:8px;">See What a Modern Redesign Could Look Like</p>
      <p style="font-size:14px;color:#6B7280;margin-bottom:4px;">We built a redesign preview for ${lead.business_name} using the real data from the audit — showing how the site could look with the issues above fixed.</p>
      <p style="font-size:13px;color:#9CA3AF;margin-top:12px;">Use the "View Redesign Preview" button in the dashboard to see the full preview.</p>
    </div>
    <p class="footer">Generated by The Bounty Hunter · Automated Website Audit<br>Verify findings independently before sending any outreach.</p>
  </div>
</body>
</html>`;
}