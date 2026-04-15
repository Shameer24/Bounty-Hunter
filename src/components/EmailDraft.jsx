'use client';

import { useState, useEffect } from 'react';
import { generateReportHtml } from '@/lib/reportHtml';
import { generateRedesignPreviewHtml } from '@/lib/sampleSiteHtml';

export default function EmailDraft({ lead }) {
  const [toEmail, setToEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const phone = lead?.scraped?.contact_info?.phones_found?.[0] || '';
  const phoneDigits = phone ? phone.replace(/[^\d+]/g, '') : '';
  const hasEmail = !!lead?.to_email;

  useEffect(() => {
    if (lead) {
      setToEmail(lead.to_email || '');
      setSubject(lead.email_subject || '');
      // Replace [YOUR_SITE_URL] placeholder with actual origin
      const origin = typeof window !== 'undefined' ? window.location.origin : '[YOUR_SITE_URL]';
      const emailBody = (lead.email_body || '').replace(/\[YOUR_SITE_URL\]/g, origin);
      setBody(emailBody);
    }
  }, [lead?.domain]);

  if (!lead) return null;

  const handleOpenEmail = () => {
    const mailto = `mailto:${encodeURIComponent(toEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailto);
  };

  const handleCopyBody = () => {
    navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
  };

  const handleDownloadReport = () => {
    const html = generateReportHtml(lead);
    downloadHtml(html, `audit-report-${lead.domain}.html`);
  };

  const handleDownloadPreview = () => {
    const html = generateRedesignPreviewHtml(lead);
    downloadHtml(html, `redesign-preview-${lead.domain}.html`);
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 space-y-4">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
        Outreach Draft
      </h3>

      {/* Contact info found */}
      <div className="flex flex-wrap gap-2">
        {hasEmail && (
          <span className="inline-flex items-center gap-1 text-xs bg-green-50 text-green-700 border border-green-200 rounded-lg px-2.5 py-1 font-medium">
            ✉ Email found
          </span>
        )}
        {phone && (
          <a
            href={`tel:${phoneDigits}`}
            className="inline-flex items-center gap-1 text-xs bg-blue-50 text-blue-700 border border-blue-200 rounded-lg px-2.5 py-1 font-medium hover:bg-blue-100 transition-colors"
          >
            📞 {phone}
          </a>
        )}
        {!hasEmail && !phone && (
          <span className="inline-flex items-center gap-1 text-xs bg-amber-50 text-amber-700 border border-amber-200 rounded-lg px-2.5 py-1 font-medium">
            No contact info found on site
          </span>
        )}
      </div>

      {/* Shareable links + download fallbacks */}
      <div className="bg-gray-50 rounded-lg p-3 space-y-3">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          Shareable Links (included in email)
        </p>
        <div className="space-y-2">
          <LinkRow
            icon="📄"
            label="Audit Report"
            path={`/api/view/report?domain=${encodeURIComponent(lead.domain)}`}
          />
          <LinkRow
            icon="✨"
            label="Redesign Preview"
            path={`/api/view/preview?domain=${encodeURIComponent(lead.domain)}`}
          />
        </div>
        <div className="border-t border-gray-200 pt-2">
          <p className="text-xs text-gray-400 mb-2">Or download as HTML files:</p>
          <div className="flex gap-2">
            <button
              onClick={handleDownloadReport}
              className="flex-1 py-1.5 px-3 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-500 hover:bg-gray-50 hover:border-gray-300 transition-colors flex items-center justify-center gap-1.5"
            >
              Download Report
            </button>
            <button
              onClick={handleDownloadPreview}
              className="flex-1 py-1.5 px-3 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-500 hover:bg-gray-50 hover:border-gray-300 transition-colors flex items-center justify-center gap-1.5"
            >
              Download Preview
            </button>
          </div>
        </div>
      </div>

      {/* To */}
      <div>
        <label className="block text-xs text-gray-400 mb-1">
          To {!toEmail && <span className="text-amber-500">(not found — enter manually{phone ? ' or call instead' : ''})</span>}
        </label>
        <input
          type="email"
          value={toEmail}
          onChange={(e) => setToEmail(e.target.value)}
          placeholder="recipient@example.com"
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors"
        />
      </div>

      {/* Subject */}
      <div>
        <label className="block text-xs text-gray-400 mb-1">Subject</label>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors"
        />
      </div>

      {/* Body */}
      <div>
        <label className="block text-xs text-gray-400 mb-1">Body</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={10}
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors resize-y font-mono leading-relaxed"
        />
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={handleOpenEmail}
          className="flex-1 py-3 bg-gray-900 text-white font-semibold rounded-xl hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
        >
          <span>✉</span>
          <span>Open in Email App</span>
        </button>
        {phone && (
          <a
            href={`tel:${phoneDigits}`}
            className="py-3 px-5 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
          >
            <span>📞</span>
            <span>Call</span>
          </a>
        )}
      </div>

      <button
        onClick={handleCopyBody}
        className="w-full py-2 text-xs text-gray-400 hover:text-gray-600 transition-colors"
      >
        Copy to clipboard
      </button>

      <p className="text-xs text-gray-400 text-center">
        Links are included in the email body. You send from your own inbox.
      </p>
    </div>
  );
}

/** Row showing a shareable link with open + copy buttons */
function LinkRow({ icon, label, path }) {
  const [copied, setCopied] = useState(false);
  const fullUrl = typeof window !== 'undefined' ? `${window.location.origin}${path}` : path;

  const handleCopy = () => {
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2">
      <span className="text-sm">{icon}</span>
      <span className="text-xs font-medium text-gray-700 flex-1 truncate">{label}</span>
      <a
        href={path}
        target="_blank"
        rel="noopener noreferrer"
        className="text-xs text-blue-600 hover:text-blue-800 font-medium"
      >
        Open
      </a>
      <button
        onClick={handleCopy}
        className="text-xs text-gray-400 hover:text-gray-600 font-medium"
      >
        {copied ? 'Copied!' : 'Copy link'}
      </button>
    </div>
  );
}

/** Trigger a browser download for an HTML string */
function downloadHtml(html, filename) {
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
