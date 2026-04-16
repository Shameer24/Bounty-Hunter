/**
 * File-backed store for audit results.
 * Keyed by domain — used to serve report/preview HTML via API routes.
 *
 * Persists to .bounty-hunter-leads.json in the project root so leads
 * survive Next.js dev-server restarts and hot reloads.
 *
 * In production this would be Redis or a database.
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

// On Vercel (and other read-only serverless hosts) the project root is not
// writable. Use /tmp instead — it's writable on all serverless platforms.
const STORE_PATH = process.env.NODE_ENV === 'production'
  ? '/tmp/.bounty-hunter-leads.json'
  : join(process.cwd(), '.bounty-hunter-leads.json');

/** In-memory cache — loaded from disk on first access */
let leads = null;

function ensureLoaded() {
  if (leads !== null) return;
  try {
    if (existsSync(STORE_PATH)) {
      const raw = readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      leads = new Map(Object.entries(parsed));
    } else {
      leads = new Map();
    }
  } catch {
    leads = new Map();
  }
}

function persist() {
  try {
    const obj = Object.fromEntries(leads);
    writeFileSync(STORE_PATH, JSON.stringify(obj, null, 2));
  } catch (err) {
    console.error('[store] Failed to persist leads:', err.message);
  }
}

export function storeLead(domain, lead) {
  ensureLoaded();
  leads.set(domain.toLowerCase(), lead);
  persist();
}

export function getLead(domain) {
  ensureLoaded();
  return leads.get(domain.toLowerCase()) || null;
}

export function getAllLeads() {
  ensureLoaded();
  return [...leads.values()];
}
