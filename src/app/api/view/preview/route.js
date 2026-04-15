/**
 * GET /api/view/preview?domain=lawyer.com
 *
 * Serves the redesign preview HTML for a given domain.
 * The recipient clicks this link in the email and sees the preview.
 */

import { getLead } from '@/lib/store';
import { generateRedesignPreviewHtml } from '@/lib/sampleSiteHtml';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const domain = searchParams.get('domain');

  if (!domain) {
    return new Response('Missing domain parameter.', { status: 400 });
  }

  const lead = getLead(domain);

  if (!lead) {
    return new Response(notFoundPage(domain), {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  const html = generateRedesignPreviewHtml(lead);

  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

function notFoundPage(domain) {
  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>Preview Not Found</title>
<style>body{font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#fafafa;color:#333;}
.card{text-align:center;max-width:400px;padding:40px;}</style></head>
<body><div class="card">
<h1 style="font-size:48px;margin-bottom:16px;">✨</h1>
<h2>Preview Not Found</h2>
<p style="color:#666;margin-top:12px;">No redesign preview found for <strong>${domain}</strong>. The lead may no longer exist in the current store. On ephemeral deployments, stored previews can disappear after cold starts or instance changes.</p>
</div></body></html>`;
}
