'use client';

import { useState } from 'react';
import AutomationDemo from './AutomationDemo';

const EXAMPLES = [
  'plumber',
  'lawyer',
  'dentist',
  'photographer',
  'roofing',
];

export default function SearchView({ onSearch }) {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('manual'); // 'manual' | 'auto'

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) onSearch(query.trim());
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-xl">
        {/* Logo / Title */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-4">🎯</div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">The Bounty Hunter</h1>
          <p className="text-gray-500 text-lg">
            Find premium domains with underperforming websites
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="flex rounded-xl border border-gray-200 bg-gray-50 p-1 mb-6">
          <button
            onClick={() => setActiveTab('manual')}
            className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'manual'
                ? 'bg-white text-gray-900 shadow-sm border border-gray-200'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            🔍 Manual Audit
          </button>
          <button
            onClick={() => setActiveTab('auto')}
            className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'auto'
                ? 'bg-white text-gray-900 shadow-sm border border-gray-200'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            ⚡ Automated Pipeline
          </button>
        </div>

        {/* Manual Mode */}
        {activeTab === 'manual' && (
          <div>
            <form onSubmit={handleSubmit} className="flex gap-3 mb-4">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter a keyword or domain (e.g. plumber)"
                className="flex-1 px-4 py-3 rounded-xl border border-gray-200 bg-white text-gray-900 text-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder:text-gray-400"
                autoFocus
              />
              <button
                type="submit"
                disabled={!query.trim()}
                className="px-6 py-3 bg-gray-900 text-white font-semibold rounded-xl hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm"
              >
                Hunt
              </button>
            </form>

            {/* Example Chips */}
            <div className="flex flex-wrap justify-center gap-2 mb-4">
              <span className="text-gray-400 text-sm mr-1">Try:</span>
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  onClick={() => { setQuery(ex); onSearch(ex); }}
                  className="px-3 py-1.5 text-sm bg-white border border-gray-200 rounded-full text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-colors"
                >
                  {ex}
                </button>
              ))}
            </div>

            <p className="text-xs text-gray-400 text-center">
              Enter a keyword to find premium .com domains, or paste a specific domain like <span className="font-mono">lawyer.com</span>
            </p>
          </div>
        )}

        {/* Automated Pipeline Mode */}
        {activeTab === 'auto' && (
          <div>
            <div className="rounded-xl border border-gray-200 bg-white p-5 mb-4 shadow-sm">
              <h2 className="text-sm font-semibold text-gray-800 mb-1">How the automated pipeline works</h2>
              <p className="text-xs text-gray-500 leading-relaxed">
                This runs the full 8-step pipeline automatically — domain generation, live checks, scraping,
                Claude Vision design scoring, pillar scoring, and Claude Haiku email drafting —
                and returns formatted leads with shareable reports. In production, this runs daily via
                a scheduled cron job and pushes Gmail drafts for each lead.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {['Domain discovery', 'Live checks', 'Scraping', 'Claude Vision', 'Scoring', 'Claude Haiku email'].map((step) => (
                  <span key={step} className="px-2 py-0.5 text-xs bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-full">
                    {step}
                  </span>
                ))}
              </div>
            </div>

            <AutomationDemo />
          </div>
        )}
      </div>
    </div>
  );
}
