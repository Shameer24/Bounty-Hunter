'use client';

import { useState } from 'react';
import { generateReportHtml } from '@/lib/reportHtml';
import { generateSampleSiteHtml } from '@/lib/sampleSiteHtml';

const PILLAR_LABELS = {
  identity: 'Identity',
  contact: 'Contact',
  links: 'Links & Nav',
  design: 'Design & UX',
};

export default function AuditReport({ lead }) {
  const [expanded, setExpanded] = useState(false);

  const handleViewReport = () => {
    const html = generateReportHtml(lead);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  const handleViewSample = () => {
    const html = generateSampleSiteHtml(lead);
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

      {/* Score Bars */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="space-y-4">
          {Object.entries(PILLAR_LABELS).map(([key, label]) => {
            const score = lead.pillar_scores?.[key] ?? 0;
            const pct = Math.round((score / 25) * 100);
            return (
              <div key={key}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-gray-500 uppercase tracking-wider text-xs">
                    {label}
                  </span>
                  <span className="font-semibold text-gray-700">{score}/25</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`score-fill h-full rounded-full ${scoreBarColor(score)}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top Issues */}
      {lead.top_issues?.length > 0 && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Top Issues
          </h3>
          <ul className="space-y-2">
            {lead.top_issues.map((issue, i) => (
              <li key={i} className="flex gap-2 text-sm text-gray-700">
                <span className="text-red-400 shrink-0">•</span>
                <span>{issue}</span>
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
          <span>View Audit Report</span>
        </button>
        <button
          onClick={handleViewSample}
          className="py-3 bg-purple-600 text-white font-semibold rounded-xl hover:bg-purple-700 transition-colors flex items-center justify-center gap-2 text-sm"
        >
          <span>🎨</span>
          <span>View Sample Redesign</span>
        </button>
      </div>

      {/* Expandable Full Details */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full px-6 py-4 flex items-center justify-between text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          <span>Full Report Details</span>
          <span className={`transition-transform ${expanded ? 'rotate-180' : ''}`}>▼</span>
        </button>

        {expanded && (
          <div className="px-6 pb-6 space-y-6 border-t border-gray-100 pt-4">
            {Object.entries(PILLAR_LABELS).map(([key, label]) => {
              const score = lead.pillar_scores?.[key] ?? 0;
              const findings = lead.pillar_findings?.[key] || [];
              return (
                <div key={key}>
                  <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    {label} — {score}/25
                  </h4>
                  <div className="space-y-1">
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
                </div>
              );
            })}

            {lead.recommendations?.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Recommendations
                </h4>
                <ol className="space-y-2">
                  {lead.recommendations.map((rec, i) => (
                    <li key={i} className="flex gap-2 text-sm text-gray-700">
                      <span className="text-blue-500 font-semibold shrink-0">{i + 1}.</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}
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
