/**
 * EntryForm.jsx
 *
 * Modal form for adding or editing a vault entry.
 */

import { useState } from 'react';
import { PasswordGenerator } from './PasswordGenerator.jsx';

const CATEGORIES = {
  password: {
    label: 'Password',
    fields: [
      { key: 'username', label: 'Username / Email', type: 'text' },
      { key: 'password', label: 'Password', type: 'password' },
      { key: 'url',      label: 'URL',      type: 'text' },
      { key: 'notes',    label: 'Notes',    type: 'textarea' },
    ],
  },
  note: {
    label: 'Secure note',
    fields: [
      { key: 'content', label: 'Note', type: 'textarea' },
    ],
  },
  apikey: {
    label: 'API Key',
    fields: [
      { key: 'key',     label: 'Key / Token', type: 'password' },
      { key: 'service', label: 'Service',     type: 'text' },
      { key: 'notes',   label: 'Notes',       type: 'textarea' },
    ],
  },
  card: {
    label: 'Card',
    fields: [
      { key: 'number',   label: 'Card number', type: 'password' },
      { key: 'expiry',   label: 'Expiry',      type: 'text' },
      { key: 'cvv',      label: 'CVV',         type: 'password' },
      { key: 'cardholder', label: 'Cardholder', type: 'text' },
    ],
  },
};

export function EntryForm({ entry, onSave, onClose }) {
  const isEdit = !!entry;
  const [category, setCategory] = useState(entry?.category || 'password');
  const [title, setTitle] = useState(entry?.title || '');
  const [fields, setFields] = useState(entry?.fields || {});
  const [showGen, setShowGen] = useState(false);
  const [saving, setSaving] = useState(false);

  const schema = CATEGORIES[category];

  const setField = (key, val) => setFields((f) => ({ ...f, [key]: val }));

  const handleSave = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onSave({
        id: entry?.id,
        category,
        title: title.trim(),
        fields,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-vault-surface border border-vault-border rounded-2xl w-full max-w-md shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-vault-border">
          <h2 className="text-vault-text font-medium text-sm">
            {isEdit ? 'Edit entry' : 'New entry'}
          </h2>
          <button onClick={onClose} className="text-vault-dim hover:text-vault-text">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="px-5 py-4 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Category picker */}
          <div className="flex gap-2 flex-wrap">
            {Object.entries(CATEGORIES).map(([key, { label }]) => (
              <button
                key={key}
                onClick={() => { setCategory(key); setFields({}); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  category === key
                    ? 'bg-vault-accent/20 border-vault-accent/50 text-vault-glow'
                    : 'bg-vault-bg border-vault-border text-vault-dim hover:text-vault-text'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Title */}
          <div>
            <label className="block text-vault-dim text-xs mb-1.5">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. GitHub, Netflix, Work VPN"
              className="w-full bg-vault-bg border border-vault-border rounded-lg px-3 py-2.5 text-vault-text text-sm placeholder:text-vault-dim/50 focus:outline-none focus:border-vault-accent/50"
            />
          </div>

          {/* Dynamic fields */}
          {schema.fields.map(({ key, label, type }) => (
            <div key={key}>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-vault-dim text-xs">{label}</label>
                {key === 'password' && (
                  <button
                    onClick={() => setShowGen((v) => !v)}
                    className="text-vault-accent/70 hover:text-vault-accent text-xs"
                  >
                    {showGen ? 'Hide generator' : 'Generate'}
                  </button>
                )}
              </div>

              {key === 'password' && showGen && (
                <div className="mb-2">
                  <PasswordGenerator onSelect={(pw) => { setField('password', pw); setShowGen(false); }} />
                </div>
              )}

              {type === 'textarea' ? (
                <textarea
                  value={fields[key] || ''}
                  onChange={(e) => setField(key, e.target.value)}
                  rows={3}
                  className="w-full bg-vault-bg border border-vault-border rounded-lg px-3 py-2.5 text-vault-text text-sm placeholder:text-vault-dim/50 focus:outline-none focus:border-vault-accent/50 resize-none font-mono"
                />
              ) : (
                <input
                  type={type}
                  value={fields[key] || ''}
                  onChange={(e) => setField(key, e.target.value)}
                  className="w-full bg-vault-bg border border-vault-border rounded-lg px-3 py-2.5 text-vault-text text-sm placeholder:text-vault-dim/50 focus:outline-none focus:border-vault-accent/50 font-mono"
                />
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex gap-2 px-5 py-4 border-t border-vault-border">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-vault-border text-vault-dim hover:text-vault-text text-sm transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !title.trim()}
            className="flex-1 py-2.5 rounded-xl bg-vault-accent hover:bg-vault-glow disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
