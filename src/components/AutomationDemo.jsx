'use client';

import { useState } from 'react';

const GRADE_COLORS = {
  A: 'bg-green-100 text-green-700 border-green-200',
  B: 'bg-blue-100 text-blue-700 border-blue-200',
  C: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  D: 'bg-orange-100 text-orange-700 border-orange-200',
  F: 'bg-red-100 text-red-700 border-red-200',
};

const PROGRESS_MESSAGES = [
  'Generating premium domain candidates...',
  'Checking which domains are live...',
  'Scraping homepage content...',
  'Analyzing visual design...',
  'Scoring across 4 pillars...',
  'Drafting outreach emails...',
  'Wrapping up leads...',
];

export default function AutomationDemo() {
  const [state, setState] = useState('idle'); // idle | loading | done | error
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [progressIdx, setProgressIdx] = useState(0);

  const runDemo = async () => {
    setState('loading');
    setResult(null);
    setErrorMsg('');
    setProgressIdx(0);

    // Cycle through progress messages while waiting
    const interval = setInterval(() => {
      setProgressIdx((i) => (i + 1) % PROGRESS_MESSAGES.length);
    }, 4000);

    try {
      const res = await fetch('/api/cron?demo=true');
      clearInterval(interval);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      const data = await res.json();
      setResult(data);
      setState('done');
    } catch (err) {
      clearInterval(interval);
      setErrorMsg(err.message || 'Something went wrong');
      setState('error');
    }
  };

  return (
    <div className="mt-6">
      {/* Trigger */}
      {state === 'idle' && (
        <button
          onClick={runDemo}
          className="w-full px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-sm flex items-center justify-center gap-2"
        >
          <span>⚡</span>
          <span>Run Live Pipeline Demo</span>
        </button>
      )}

      {/* Loading */}
      {state === 'loading' && (
        <div className="rounded-xl border border-indigo-100 bg-indigo-50 px-5 py-6 text-center">
          <div className="flex justify-center mb-3">
            <div className="w-7 h-7 border-4 border-indigo-300 border-t-indigo-600 rounded-full animate-spin" />
          </div>
          <p className="text-indigo-700 font-medium text-sm">{PROGRESS_MESSAGES[progressIdx]}</p>
          <p className="text-indigo-400 text-xs mt-1">~30–60 seconds — running the full pipeline</p>
        </div>
      )}

      {/* Error */}
      {state === 'error' && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4">
          <p className="text-red-700 text-sm font-medium">Pipeline error: {errorMsg}</p>
          <button
            onClick={() => setState('idle')}
            className="mt-3 text-xs text-red-500 underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Results */}
      {state === 'done' && result && (
        <div className="space-y-4">
          {/* Summary bar */}
          <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
            <div className="text-sm text-gray-500">
              Keyword: <span className="font-semibold text-gray-800">{result.keywords?.[0]}</span>
            </div>
            <div className="text-sm text-gray-500">
              {result.total} lead{result.total !== 1 ? 's' : ''} found
            </div>
            <div className="text-xs text-gray-400">{result.date}</div>
          </div>

          {/* Lead cards */}
          {result.leads?.slice(0, 3).map((lead, i) => (
            <div key={i} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 truncate">{lead.domain}</p>
                  {lead.business_name && lead.business_name !== lead.domain && (
                    <p className="text-xs text-gray-400 truncate">{lead.business_name}</p>
                  )}
                </div>
                <span className={`inline-flex items-center justify-center w-9 h-9 rounded-full text-sm font-bold border flex-shrink-0 ${GRADE_COLORS[lead.grade] || GRADE_COLORS.F}`}>
                  {lead.grade}
                </span>
              </div>

              {/* Top issues */}
              {lead.top_issues?.length > 0 && (
                <div className="mb-3">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Top Issues</p>
                  <ul className="space-y-1">
                    {lead.top_issues.slice(0, 2).map((issue, j) => (
                      <li key={j} className="text-xs text-gray-600 flex gap-1">
                        <span className="text-red-400 flex-shrink-0">✗</span>
                        <span>{issue}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Email subject */}
              {lead.email_subject && (
                <div className="mb-3 px-3 py-2 bg-gray-50 rounded-lg border border-gray-100">
                  <p className="text-xs font-medium text-gray-500 mb-0.5">Drafted email subject</p>
                  <p className="text-xs text-gray-700 italic">"{lead.email_subject}"</p>
                </div>
              )}

              {/* Links */}
              <div className="flex gap-3">
                {lead.report_url && (
                  <a
                    href={lead.report_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-600 hover:underline"
                  >
                    View Report →
                  </a>
                )}
                {lead.preview_url && (
                  <a
                    href={lead.preview_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-indigo-600 hover:underline"
                  >
                    Preview Redesign →
                  </a>
                )}
              </div>
            </div>
          ))}

          {/* Run again */}
          <button
            onClick={() => setState('idle')}
            className="w-full text-sm text-gray-400 hover:text-gray-600 py-1 underline transition-colors"
          >
            Run again with a different keyword
          </button>
        </div>
      )}
    </div>
  );
}
