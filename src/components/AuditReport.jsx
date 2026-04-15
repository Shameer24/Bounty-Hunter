'use client';

import { useState } from 'react';
import { generateReportHtml } from '@/lib/reportHtml';
import { generateRedesignPreviewHtml } from '@/lib/sampleSiteHtml';

const PILLAR_LABELS = {
  identity: 'Identity',
  contact: 'Contact',
  links: 'Links & Nav',
  design: 'Design & UX',
};

export default function AuditReport({ lead }) {
  const [expandedPillar, setExpandedPillar] = useState(null);

  const handleViewReport = () => {
    const html = generateReportHtml(lead);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  const handleViewRedesign = () => {
    const html = generateRedesignPreviewHtml(lead);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  if (!lead) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        Select a lead to view the audit report
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header: Grade + Score */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-1">
          <div>
            <h2 className="text-lg font-bold text-gray-900">{lead.business_name}</h2>
            <p className="text-sm text-gray-400">{lead.domain}</p>
          </div>
          <div className="text-center">
            <div className={`text-5xl font-bold ${gradeTextColor(lead.grade)}`}>
              {lead.grade}
            </div>
            <p className="text-sm font-semibold text-gray-600 mt-1">
              {lead.total_score} / 100
            </p>
          </div>
        </div>
      </div>

      {/* Score Bars — each expandable to show findings */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {Object.entries(PILLAR_LABELS).map(([key, label]) => {
          const score = lead.pillar_scores?.[key] ?? 0;
          const pct = Math.round((score / 25) * 100);
          const findings = lead.pillar_findings?.[key] || [];
          const isExpanded = expandedPillar === key;

          return (
            <div key={key} className="border-b border-gray-50 last:border-b-0">
              <button
                onClick={() => setExpandedPillar(isExpanded ? null : key)}
                className="w-full px-5 py-4 hover:bg-gray-50/50 transition-colors text-left"
              >
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-gray-500 uppercase tracking-wider text-xs">
                    {label}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-700">{score}/25</span>
                    <span className={`text-xs transition-transform ${isExpanded ? 'rotate-180' : ''}`}>▼</span>
                  </div>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${scoreBarColor(score)}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>

              {isExpanded && findings.length > 0 && (
                <div className="px-5 pb-4 space-y-1.5">
                  {findings.map((f, i) => {
                    const finding = typeof f === 'string' ? { text: f, pass: false } : f;
                    return (
                      <div key={i} className="flex gap-2 text-sm">
                        <span className={`shrink-0 ${finding.pass ? 'text-green-500' : 'text-red-400'}`}>
                          {finding.pass ? '✓' : '✗'}
                        </span>
                        <span className="text-gray-700">{finding.text}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Top Issues — compact */}
      {lead.top_issues?.length > 0 && (
        <div className="bg-red-50/50 rounded-xl p-4 border border-red-100">
          <h3 className="text-xs font-semibold text-red-500 uppercase tracking-wider mb-2">
            Top Issues
          </h3>
          <ul className="space-y-1.5">
            {lead.top_issues.map((issue, i) => (
              <li key={i} className="flex gap-2 text-sm text-gray-700">
                <span className="text-red-400 shrink-0">{i + 1}.</span>
                <span>{issue}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Recommendations — compact */}
      {lead.recommendations?.length > 0 && (
        <div className="bg-blue-50/50 rounded-xl p-4 border border-blue-100">
          <h3 className="text-xs font-semibold text-blue-500 uppercase tracking-wider mb-2">
            Recommendations
          </h3>
          <ul className="space-y-1.5">
            {lead.recommendations.map((rec, i) => (
              <li key={i} className="flex gap-2 text-sm text-gray-700">
                <span className="text-blue-500 font-semibold shrink-0">{i + 1}.</span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={handleViewReport}
          className="py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 text-sm"
        >
          <span>📄</span>
          <span>Full Audit Report</span>
        </button>
        <button
          onClick={handleViewRedesign}
          className="py-3 bg-purple-600 text-white font-semibold rounded-xl hover:bg-purple-700 transition-colors flex items-center justify-center gap-2 text-sm"
        >
          <span>✨</span>
          <span>Redesign Preview</span>
        </button>
      </div>
    </div>
  );
}

function gradeTextColor(grade) {
  switch (grade) {
    case 'A': case 'B': return 'text-green-500';
    case 'C': return 'text-amber-500';
    default: return 'text-red-500';
  }
}

function scoreBarColor(score) {
  if (score >= 20) return 'bg-green-400';
  if (score >= 15) return 'bg-green-300';
  if (score >= 10) return 'bg-amber-400';
  if (score >= 5) return 'bg-orange-400';
  return 'bg-red-400';
}
