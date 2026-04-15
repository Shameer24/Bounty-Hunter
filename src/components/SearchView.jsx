'use client';

import { useState } from 'react';

const EXAMPLES = [
  'plumber',
  'lawyer',
  'dentist',
  'photographer',
  'roofing',
];

export default function SearchView({ onSearch }) {
  const [query, setQuery] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) onSearch(query.trim());
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-xl text-center">
        {/* Logo / Title */}
        <div className="mb-8">
          <div className="text-5xl mb-4">🎯</div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">The Bounty Hunter</h1>
          <p className="text-gray-500 text-lg">
            Find premium domains with underperforming websites
          </p>
        </div>

        {/* Search Form */}
        <form onSubmit={handleSubmit} className="flex gap-3 mb-6">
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
        <div className="flex flex-wrap justify-center gap-2">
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

        {/* Hint */}
        <p className="mt-6 text-xs text-gray-400 max-w-md mx-auto">
          Enter a keyword to find premium .com domains, or paste a specific domain like <span className="font-mono">lawyer.com</span> to audit it directly.
        </p>
      </div>
    </div>
  );
}
