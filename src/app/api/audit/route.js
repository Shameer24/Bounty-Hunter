/**
 * POST /api/audit
 *
 * Accepts { query: string } and streams NDJSON progress events back to the client.
 *
 * Events:
 *   { type: "status",   message: string }
 *   { type: "targets",  count: number, targets: array }
 *   { type: "progress", completed: number, total: number, domain: string }
 *   { type: "complete", leads: array }
 *   { type: "error",    message: string }
 */

import { runPipeline } from '@/lib/pipeline';

export const maxDuration = 60; // Vercel streaming timeout

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { query } = body;
  if (!query || typeof query !== 'string' || query.trim().length === 0) {
    return Response.json({ error: 'Missing or empty "query" field' }, { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const emit = (event) => {
        try {
          controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));
        } catch {
          // Stream may have been closed by the client
        }
      };

      try {
        await runPipeline(query.trim(), emit);
      } catch (err) {
        emit({ type: 'error', message: err.message || 'Pipeline failed unexpectedly' });
      }

      try {
        controller.close();
      } catch {
        // Already closed
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
