/**
 * useWebAuthn.js
 *
 * Hook managing passkey registration and authentication state.
 */

import { useState, useCallback } from 'react';
import { registerPasskey, authenticatePasskey, isWebAuthnAvailable } from '../lib/webauthn.js';
import { deriveVaultKey } from '../lib/crypto.js';
import { saveCredentialId, loadCredentialId, hasVault } from '../lib/vault.js';

export function useWebAuthn() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const supported = isWebAuthnAvailable();

  /**
   * Register a new passkey and return the derived vault key.
   * @returns {Promise<CryptoKey>}
   */
  const register = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { credentialId, prfOutput } = await registerPasskey();
      await saveCredentialId(credentialId);
      const vaultKey = await deriveVaultKey(prfOutput);
      return vaultKey;
    } catch (err) {
      const msg = err.name === 'NotAllowedError'
        ? 'Registration cancelled or timed out.'
        : err.message;
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Authenticate with the stored passkey and return the derived vault key.
   * @returns {Promise<CryptoKey>}
   */
  const authenticate = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const credentialId = await loadCredentialId();
      if (!credentialId) throw new Error('No vault found on this device.');
      const prfOutput = await authenticatePasskey(credentialId);
      const vaultKey = await deriveVaultKey(prfOutput);
      return vaultKey;
    } catch (err) {
      const msg = err.name === 'NotAllowedError'
        ? 'Authentication cancelled or timed out.'
        : err.message;
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { register, authenticate, supported, loading, error, setError };
}
