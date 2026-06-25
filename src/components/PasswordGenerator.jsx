/**
 * PasswordGenerator.jsx
 *
 * Inline password generator with entropy display.
 * Can be embedded in the entry form or used standalone.
 */

import { useState, useCallback } from 'react';
import { generatePassword, entropyBits } from '../lib/crypto.js';

export function PasswordGenerator({ onSelect }) {
  const [options, setOptions] = useState({ length: 24, uppercase: true, numbers: true, symbols: true });
  const [password, setPassword] = useState(() => generatePassword({ length: 24, uppercase: true, numbers: true, symbols: true }));
  const [copied, setCopied] = useState(false);

  const regen = useCallback((opts = options) => {
    setPassword(generatePassword(opts));
    setCopied(false);
  }, [options]);

  const toggle = (key) => {
    const next = { ...options, [key]: !options[key] };
    setOptions(next);
    regen(next);
  };

  const setLength = (v) => {
    const next = { ...options, length: Number(v) };
    setOptions(next);
    regen(next);
  };

  const copy = () => {
    navigator.clipboard.writeText(password);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const entropy = entropyBits(password);
  const strength = entropy < 50 ? { label: 'Weak', color: 'text-vault-danger' }
    : entropy < 80 ? { label: 'Fair', color: 'text-yellow-400' }
    : entropy < 100 ? { label: 'Strong', color: 'text-vault-ok' }
    : { label: 'Very strong', color: 'text-vault-ok' };

  return (
    <div className="bg-vault-surface border border-vault-border rounded-xl p-4 space-y-4">
      {/* Password display */}
      <div className="bg-vault-bg rounded-lg px-4 py-3 font-mono text-sm text-vault-text break-all leading-relaxed">
        {password}
      </div>

      {/* Entropy */}
      <div className="flex items-center justify-between text-xs">
        <span className="text-vault-dim font-mono">{entropy} bits entropy</span>
        <span className={`font-medium ${strength.color}`}>{strength.label}</span>
      </div>

      {/* Length slider */}
      <div className="space-y-1">
        <div className="flex justify-between text-xs text-vault-dim">
          <span>Length</span>
          <span className="font-mono">{options.length}</span>
        </div>
        <input
          type="range"
          min={8}
          max={64}
          value={options.length}
          onChange={(e) => setLength(e.target.value)}
          className="w-full accent-vault-accent"
        />
      </div>

      {/* Toggles */}
      <div className="flex gap-2 flex-wrap">
        {[
          { key: 'uppercase', label: 'A–Z' },
          { key: 'numbers',   label: '0–9' },
          { key: 'symbols',   label: '!@#' },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => toggle(key)}
            className={`px-3 py-1 rounded-lg text-xs font-mono border transition-colors ${
              options[key]
                ? 'bg-vault-accent/20 border-vault-accent/50 text-vault-glow'
                : 'bg-vault-muted border-vault-border text-vault-dim'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={() => regen()}
          className="flex-1 py-2 rounded-lg border border-vault-border text-vault-dim hover:text-vault-text hover:border-vault-muted text-sm transition-colors"
        >
          Regenerate
        </button>
        <button
          onClick={copy}
          className="flex-1 py-2 rounded-lg border border-vault-border text-vault-dim hover:text-vault-text hover:border-vault-muted text-sm transition-colors"
        >
          {copied ? '✓ Copied' : 'Copy'}
        </button>
        {onSelect && (
          <button
            onClick={() => onSelect(password)}
            className="flex-1 py-2 rounded-lg bg-vault-accent/20 border border-vault-accent/40 text-vault-glow hover:bg-vault-accent/30 text-sm transition-colors"
          >
            Use this
          </button>
        )}
      </div>
    </div>
  );
}
