/**
 * useVault.js
 *
 * Core vault state hook. Manages the in-memory vault key,
 * entry loading, saving, and deletion.
 */

import { useState, useCallback, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { saveEntry, loadAllEntries, deleteEntry, exportVault } from '../lib/vault.js';

export function useVault() {
  const vaultKeyRef = useRef(null); // CryptoKey — never stored anywhere
  const [entries, setEntries] = useState([]);
  const [locked, setLocked] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Unlock the vault with a derived CryptoKey.
   * Called after successful WebAuthn authentication.
   */
  const unlock = useCallback(async (vaultKey) => {
    setLoading(true);
    try {
      vaultKeyRef.current = vaultKey;
      const loaded = await loadAllEntries(vaultKey);
      setEntries(loaded);
      setLocked(false);
    } catch (err) {
      setError('Failed to decrypt vault. Wrong key?');
      vaultKeyRef.current = null;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Lock the vault — zero the key reference.
   */
  const lock = useCallback(() => {
    vaultKeyRef.current = null;
    setEntries([]);
    setLocked(true);
    setError(null);
  }, []);

  /**
   * Add or update a vault entry.
   *
   * @param {object} entry - { id?, category, title, fields }
   */
  const putEntry = useCallback(async (entry) => {
    if (!vaultKeyRef.current) throw new Error('Vault is locked.');
    const fullEntry = { ...entry, id: entry.id || uuidv4() };
    await saveEntry(vaultKeyRef.current, fullEntry);
    setEntries((prev) => {
      const idx = prev.findIndex((e) => e.id === fullEntry.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...fullEntry, updatedAt: new Date().toISOString() };
        return next;
      }
      return [{ ...fullEntry, updatedAt: new Date().toISOString() }, ...prev];
    });
  }, []);

  /**
   * Remove a vault entry.
   * @param {string} id
   */
  const removeEntry = useCallback(async (id) => {
    if (!vaultKeyRef.current) throw new Error('Vault is locked.');
    await deleteEntry(id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }, []);

  /**
   * Export raw encrypted vault JSON.
   */
  const exportJSON = useCallback(async () => {
    const json = await exportVault();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vault-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  return {
    locked,
    loading,
    error,
    entries,
    unlock,
    lock,
    putEntry,
    removeEntry,
    exportJSON,
  };
}
