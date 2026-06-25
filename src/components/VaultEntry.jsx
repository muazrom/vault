/**
 * VaultEntry.jsx
 *
 * Renders a single vault entry card with copy actions and delete.
 */

import { useState } from 'react';

const CATEGORY_ICONS = {
  password: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ),
  note: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
    </svg>
  ),
  apikey: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="7.5" cy="15.5" r="5.5" /><path d="m21 2-9.6 9.6" /><path d="m15.5 7.5 3 3L22 7l-3-3" />
    </svg>
  ),
  card: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="4" width="22" height="16" rx="2" ry="2" /><line x1="1" y1="10" x2="23" y2="10" />
    </svg>
  ),
};

export function VaultEntry({ entry, onEdit, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const [revealed, setRevealed] = useState({});
  const [copied, setCopied] = useState(null);

  const copyField = (label, value) => {
    navigator.clipboard.writeText(value);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  };

  const sensitiveFields = ['password', 'secret', 'key', 'cvv', 'pin', 'token'];
  const isSensitive = (key) => sensitiveFields.some((s) => key.toLowerCase().includes(s));

  return (
    <div className="bg-vault-surface border border-vault-border rounded-xl overflow-hidden transition-all duration-150 hover:border-vault-muted">
      {/* Header */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left"
      >
        <span className="text-vault-dim">{CATEGORY_ICONS[entry.category] || CATEGORY_ICONS.password}</span>
        <span className="flex-1 text-vault-text text-sm font-medium truncate">{entry.title}</span>
        <span className="text-vault-dim text-xs font-mono">{entry.category}</span>
        <svg
          className={`text-vault-dim transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`}
          width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {/* Expanded fields */}
      {expanded && (
        <div className="border-t border-vault-border px-4 py-3 space-y-2">
          {Object.entries(entry.fields).map(([key, value]) => {
            if (!value) return null;
            const sensitive = isSensitive(key);
            const isRevealed = revealed[key];

            return (
              <div key={key} className="flex items-center gap-2 group">
                <span className="text-vault-dim text-xs w-24 shrink-0 capitalize">{key}</span>
                <span className="flex-1 font-mono text-xs text-vault-text truncate">
                  {sensitive && !isRevealed ? '••••••••••••' : value}
                </span>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {sensitive && (
                    <button
                      onClick={() => setRevealed((r) => ({ ...r, [key]: !r[key] }))}
                      className="text-vault-dim hover:text-vault-text p-1"
                      title={isRevealed ? 'Hide' : 'Reveal'}
                    >
                      <EyeIcon open={isRevealed} />
                    </button>
                  )}
                  <button
                    onClick={() => copyField(key, value)}
                    className="text-vault-dim hover:text-vault-text p-1"
                    title="Copy"
                  >
                    {copied === key ? (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#5af7a0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            );
          })}

          {/* Entry actions */}
          <div className="flex gap-2 pt-2 border-t border-vault-border mt-2">
            <button
              onClick={() => onEdit(entry)}
              className="text-xs text-vault-dim hover:text-vault-text px-3 py-1 rounded-lg hover:bg-vault-muted transition-colors"
            >
              Edit
            </button>
            <button
              onClick={() => onDelete(entry.id)}
              className="text-xs text-vault-danger/70 hover:text-vault-danger px-3 py-1 rounded-lg hover:bg-vault-danger/10 transition-colors ml-auto"
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function EyeIcon({ open }) {
  return open ? (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
    </svg>
  );
}
