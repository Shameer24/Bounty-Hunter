'use client';

import { useState, useCallback } from 'react';
import SearchView from '@/components/SearchView';
import LoadingState from '@/components/LoadingState';
import LeadList from '@/components/LeadList';
import AuditReport from '@/components/AuditReport';
import EmailDraft from '@/components/EmailDraft';

export default function Home() {
  const [state, setState] = useState('idle'); // idle | loading | results | error
  const [query, setQuery] = useState('');
  const [progress, setProgress] = useState({
    message: '',
    completed: 0,
    total: 0,
    targets: [],
  });
  const [leads, setLeads] = useState([]);
  const [selectedLead, setSelectedLead] = useState(null);
  const [error, setError] = useState(null);

  // -------------------------------------------------------------------
  // Start a search
  // -------------------------------------------------------------------
  const handleSearch = useCallback(async (q) => {
    setQuery(q);
    setState('loading');
    setError(null);
    setLeads([]);
    setSelectedLead(null);
    setProgress({ message: 'Finding premium domains...', completed: 0, total: 0, targets: [] });

    try {
      const response = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || `Server error ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const event = JSON.parse(line);
            handleEvent(event);
          } catch {
            // Skip unparseable lines
          }
        }
      }

      // Process remaining buffer
      if (buffer.trim()) {
        try {
          handleEvent(JSON.parse(buffer));
        } catch { /* skip */ }
      }
    } catch (err) {
      setError(err.message || 'Something went wrong');
      setState('error');
    }
  }, []);

  // -------------------------------------------------------------------
  // Handle streamed events
  // -------------------------------------------------------------------
  const handleEvent = useCallback((event) => {
    switch (event.type) {
      case 'status':
        setProgress((p) => ({ ...p, message: event.message }));
        break;

      case 'targets':
        setProgress((p) => ({
          ...p,
          total: event.count,
          targets: event.targets.map((t) => ({
            ...t,
            status: 'pending',
          })),
        }));
        break;

      case 'progress':
        setProgress((p) => ({
          ...p,
          completed: event.completed,
          message: `Auditing sites... ${event.completed} of ${p.total} complete`,
          targets: p.targets.map((t) =>
            t.domain === event.domain
              ? { ...t, status: 'done', grade: event.grade, score: event.score }
              : t
          ),
        }));
        break;

      case 'complete':
        setLeads(event.leads || []);
        setSelectedLead(event.leads?.[0] || null);
        setState('results');
        break;

      case 'error':
        setError(event.message);
        setState('error');
        break;
    }
  }, []);

  // -------------------------------------------------------------------
  // Reset
  // -------------------------------------------------------------------
  const handleReset = () => {
    setState('idle');
    setQuery('');
    setLeads([]);
    setSelectedLead(null);
    setError(null);
  };

  // -------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------

  if (state === 'idle') {
    return <SearchView onSearch={handleSearch} />;
  }

  if (state === 'loading') {
    return <LoadingState progress={progress} />;
  }

  if (state === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="text-4xl mb-4">⚠️</div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Something went wrong</h2>
          <p className="text-gray-500 mb-6">{error}</p>
          <button
            onClick={handleReset}
            className="px-6 py-3 bg-gray-900 text-white font-semibold rounded-xl hover:bg-gray-800 transition-colors"
          >
            ← Try Again
          </button>
        </div>
      </div>
    );
  }

  // Results dashboard
  return (
    <div className="min-h-screen flex flex-col">
      {/* Top bar */}
      <div className="bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <button
          onClick={handleReset}
          className="text-sm text-gray-500 hover:text-gray-900 transition-colors flex items-center gap-1"
        >
          ← New Search
        </button>
        <p className="text-sm text-gray-500">
          <span className="font-semibold text-gray-700">{leads.length}</span> leads found
          {query && <> for &ldquo;{query}&rdquo;</>}
        </p>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col md:flex-row">
        {/* Left panel: Lead list */}
        <div className="w-full md:w-80 lg:w-96 md:border-r border-gray-100 bg-gray-50/50 md:h-[calc(100vh-53px)] md:overflow-y-auto">
          <div className="p-3">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-2">
              Leads — worst first
            </p>
            <LeadList
              leads={leads}
              selectedDomain={selectedLead?.domain}
              onSelect={setSelectedLead}
            />
          </div>
        </div>

        {/* Right panel: Detail */}
        <div className="flex-1 md:h-[calc(100vh-53px)] md:overflow-y-auto">
          <div className="max-w-2xl mx-auto p-4 md:p-6 space-y-6">
            <AuditReport lead={selectedLead} />
            <EmailDraft lead={selectedLead} />

            {/* Footer */}
            <p className="text-center text-xs text-gray-400 pb-4">
              Generated by The Bounty Hunter · Automated Website Audit · Verify findings independently
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
