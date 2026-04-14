'use client';

import { useState, useEffect } from 'react';

export default function EmailDraft({ lead }) {
  const [toEmail, setToEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  useEffect(() => {
    if (lead) {
      setToEmail(lead.to_email || '');
      setSubject(lead.email_subject || '');
      setBody(lead.email_body || '');
    }
  }, [lead?.domain]);

  if (!lead) return null;

  const handleOpenEmail = () => {
    const mailto = `mailto:${encodeURIComponent(toEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailto);
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 space-y-4">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
        Email Draft
      </h3>

      {/* To */}
      <div>
        <label className="block text-xs text-gray-400 mb-1">
          To {!toEmail && <span className="text-amber-500">(not found on site — enter manually)</span>}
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
          rows={12}
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors resize-y font-mono leading-relaxed"
        />
      </div>

      {/* Actions */}
      <button
        onClick={handleOpenEmail}
        className="w-full py-3 bg-gray-900 text-white font-semibold rounded-xl hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
      >
        <span>✉</span>
        <span>Open in Email App</span>
      </button>

      <p className="text-xs text-gray-400 text-center">
        Opens your default mail client pre-filled. You send from your own inbox.
      </p>
    </div>
  );
}
