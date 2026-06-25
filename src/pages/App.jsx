/**
 * App.jsx
 *
 * Root component. Orchestrates the lock/unlock flow and main vault UI.
 */

import { useState } from 'react';
import { useVault } from '../hooks/useVault.js';
import { useWebAuthn } from '../hooks/useWebAuthn.js';
import { UnlockScreen } from '../components/UnlockScreen.jsx';
import { VaultEntry } from '../components/VaultEntry.jsx';
import { EntryForm } from '../components/EntryForm.jsx';

const CATEGORIES = ['all', 'password', 'note', 'apikey', 'card'];

export default function App() {
  const { locked, loading: vaultLoading, entries, unlock, lock, putEntry, removeEntry, exportJSON } = useVault();
  const { register, authenticate, loading: authLoading, error: authError, setError } = useWebAuthn();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [formEntry, setFormEntry] = useState(undefined); // undefined = closed, null = new, obj = edit

  const loading = vaultLoading || authLoading;

  const handleRegister = async () => {
    try {
      const key = await register();
      await unlock(key);
    } catch {}
  };

  const handleUnlock = async () => {
    try {
      const key = await authenticate();
      await unlock(key);
    } catch {}
  };

  if (locked) {
    return (
      <UnlockScreen
        onRegister={handleRegister}
        onUnlock={handleUnlock}
        loading={loading}
        error={authError}
      />
    );
  }

  const filtered = entries.filter((e) => {
    const matchesCategory = filter === 'all' || e.category === filter;
    const matchesSearch = !search || e.title.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-vault-bg">
      {/* Top bar */}
      <header className="sticky top-0 z-10 bg-vault-bg/90 backdrop-blur border-b border-vault-border px-4 py-3 flex items-center gap-3">
        <span className="font-mono text-vault-accent font-medium text-sm tracking-wide">vault</span>
        <div className="flex-1 relative">
          <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 text-vault-dim" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-vault-surface border border-vault-border rounded-lg pl-8 pr-3 py-2 text-vault-text text-sm placeholder:text-vault-dim/50 focus:outline-none focus:border-vault-accent/50"
          />
        </div>
        <button
          onClick={() => setFormEntry(null)}
          className="bg-vault-accent hover:bg-vault-glow text-white text-sm px-3 py-2 rounded-lg font-medium transition-colors flex items-center gap-1.5"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New
        </button>
        <button
          onClick={lock}
          className="text-vault-dim hover:text-vault-text p-2 rounded-lg hover:bg-vault-surface transition-colors"
          title="Lock vault"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </button>
      </header>

      {/* Category filter */}
      <div className="flex gap-2 px-4 py-3 overflow-x-auto scrollbar-hide">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`shrink-0 px-3 py-1.5 rounded-lg text-xs capitalize border transition-colors ${
              filter === cat
                ? 'bg-vault-accent/20 border-vault-accent/40 text-vault-glow'
                : 'bg-vault-surface border-vault-border text-vault-dim hover:text-vault-text'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Entry list */}
      <main className="px-4 pb-8 space-y-2 max-w-2xl mx-auto">
        {filtered.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-vault-dim text-sm">
              {entries.length === 0
                ? 'Your vault is empty. Add your first entry.'
                : 'No entries match your search.'}
            </p>
          </div>
        ) : (
          filtered.map((entry) => (
            <VaultEntry
              key={entry.id}
              entry={entry}
              onEdit={(e) => setFormEntry(e)}
              onDelete={removeEntry}
            />
          ))
        )}
      </main>

      {/* Footer actions */}
      {entries.length > 0 && (
        <div className="fixed bottom-4 right-4">
          <button
            onClick={exportJSON}
            className="text-vault-dim hover:text-vault-text text-xs bg-vault-surface border border-vault-border rounded-lg px-3 py-2 transition-colors"
            title="Export encrypted backup"
          >
            Export backup
          </button>
        </div>
      )}

      {/* Entry form modal */}
      {formEntry !== undefined && (
        <EntryForm
          entry={formEntry}
          onSave={putEntry}
          onClose={() => setFormEntry(undefined)}
        />
      )}
    </div>
  );
}
