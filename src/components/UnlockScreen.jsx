/**
 * UnlockScreen.jsx
 *
 * Shown when the vault is locked. Handles first-time setup and
 * subsequent unlock via passkey / hardware key.
 */

import { useState, useEffect } from 'react';
import { hasVault } from '../lib/vault.js';
import { isWebAuthnAvailable } from '../lib/webauthn.js';

export function UnlockScreen({ onRegister, onUnlock, loading, error }) {
  const [vaultExists, setVaultExists] = useState(null); // null = checking
  const supported = isWebAuthnAvailable();

  useEffect(() => {
    hasVault().then(setVaultExists);
  }, []);

  if (vaultExists === null) {
    return (
      <div className="flex items-center justify-center h-screen bg-vault-bg">
        <div className="w-1 h-1 bg-vault-accent rounded-full animate-ping" />
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-vault-bg px-4">
      {/* Logo mark */}
      <div className="mb-10 flex flex-col items-center gap-3">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl bg-vault-surface border border-vault-border flex items-center justify-center glow-accent">
            <LockIcon />
          </div>
          <div className="absolute -inset-2 rounded-3xl bg-vault-accent/10 blur-xl -z-10" />
        </div>
        <h1 className="font-mono text-2xl font-medium text-vault-text tracking-tight">
          vault
        </h1>
        <p className="text-vault-dim text-sm text-center max-w-xs">
          {vaultExists
            ? 'Touch your key or use biometrics to unlock.'
            : 'Set up your vault with a passkey or hardware key.'}
        </p>
      </div>

      {/* Main action */}
      <div className="w-full max-w-sm space-y-3">
        {!supported && (
          <div className="bg-vault-danger/10 border border-vault-danger/30 rounded-xl p-4 text-vault-danger text-sm text-center">
            WebAuthn is not available in this browser. Use Chrome 116+, Safari 17+, or Firefox 119+.
          </div>
        )}

        {error && (
          <div className="bg-vault-danger/10 border border-vault-danger/30 rounded-xl p-4 text-vault-danger text-sm">
            {error}
          </div>
        )}

        {vaultExists ? (
          <button
            onClick={onUnlock}
            disabled={loading || !supported}
            className="w-full flex items-center justify-center gap-3 bg-vault-accent hover:bg-vault-glow disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium py-4 rounded-xl transition-colors duration-150 glow-accent-strong"
          >
            {loading ? (
              <Spinner />
            ) : (
              <>
                <KeyIcon />
                Unlock vault
              </>
            )}
          </button>
        ) : (
          <>
            <button
              onClick={onRegister}
              disabled={loading || !supported}
              className="w-full flex items-center justify-center gap-3 bg-vault-accent hover:bg-vault-glow disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium py-4 rounded-xl transition-colors duration-150 glow-accent-strong"
            >
              {loading ? <Spinner /> : (
                <>
                  <FingerprintIcon />
                  Create vault
                </>
              )}
            </button>
            <p className="text-vault-dim text-xs text-center px-4">
              Your vault never leaves this device. The key is your hardware authenticator or biometric — there is no password.
            </p>
          </>
        )}
      </div>

      {/* Footer note */}
      <p className="mt-16 font-mono text-vault-dim/40 text-xs">
        zero-knowledge · offline-first · open source
      </p>
    </div>
  );
}

function LockIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#7c6af7" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function KeyIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="7.5" cy="15.5" r="5.5" />
      <path d="m21 2-9.6 9.6" />
      <path d="m15.5 7.5 3 3L22 7l-3-3" />
    </svg>
  );
}

function FingerprintIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 13.5V12a10 10 0 0 1 20 0v1.5" />
      <path d="M6 12a6 6 0 0 1 12 0" />
      <path d="M10 12a2 2 0 0 1 4 0" />
      <path d="M12 12v9" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}
