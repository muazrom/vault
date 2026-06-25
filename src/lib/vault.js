/**
 * vault.js
 *
 * Vault persistence layer — reads and writes encrypted entries to IndexedDB.
 *
 * Schema:
 *   vault_meta  — credential ID and vault configuration
 *   vault_entries — individually encrypted password/note/etc entries
 */

import { openDB } from 'idb';
import { encrypt, decrypt } from './crypto.js';

const DB_NAME = 'vault-db';
const DB_VERSION = 1;

async function getDB() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('vault_meta')) {
        db.createObjectStore('vault_meta', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('vault_entries')) {
        const store = db.createObjectStore('vault_entries', { keyPath: 'id' });
        store.createIndex('by_category', 'category');
        store.createIndex('by_updated', 'updatedAt');
      }
    },
  });
}

// ─── Meta (credential) ────────────────────────────────────────────────────────

/**
 * Save the credential ID after successful registration.
 * @param {Uint8Array} credentialId
 */
export async function saveCredentialId(credentialId) {
  const db = await getDB();
  await db.put('vault_meta', {
    id: 'config',
    credentialId: Array.from(credentialId), // serialize for IndexedDB
    createdAt: new Date().toISOString(),
  });
}

/**
 * Load the stored credential ID, or null if vault not yet set up.
 * @returns {Promise<Uint8Array | null>}
 */
export async function loadCredentialId() {
  const db = await getDB();
  const meta = await db.get('vault_meta', 'config');
  if (!meta) return null;
  return new Uint8Array(meta.credentialId);
}

/**
 * Check whether a vault has been set up on this device.
 * @returns {Promise<boolean>}
 */
export async function hasVault() {
  const cid = await loadCredentialId();
  return cid !== null;
}

// ─── Entries ──────────────────────────────────────────────────────────────────

/**
 * Save a vault entry (encrypts before writing).
 *
 * @param {CryptoKey} key - The in-memory vault key
 * @param {object} entry - Plain entry object
 * @param {string} entry.id
 * @param {string} entry.category - 'password' | 'note' | 'apikey' | 'card'
 * @param {string} entry.title
 * @param {object} entry.fields - Category-specific fields
 */
export async function saveEntry(key, entry) {
  const { iv, ciphertext } = await encrypt(key, JSON.stringify(entry.fields));
  const db = await getDB();
  await db.put('vault_entries', {
    id: entry.id,
    category: entry.category,
    title: entry.title,
    iv: Array.from(iv),
    ciphertext: Array.from(ciphertext),
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Load and decrypt all vault entries.
 *
 * @param {CryptoKey} key
 * @returns {Promise<Array>}
 */
export async function loadAllEntries(key) {
  const db = await getDB();
  const rows = await db.getAll('vault_entries');

  const entries = await Promise.all(
    rows.map(async (row) => {
      try {
        const fields = JSON.parse(
          await decrypt(key, new Uint8Array(row.iv), new Uint8Array(row.ciphertext))
        );
        return {
          id: row.id,
          category: row.category,
          title: row.title,
          fields,
          updatedAt: row.updatedAt,
        };
      } catch {
        // Decryption failure — wrong key or corrupted entry
        return null;
      }
    })
  );

  return entries.filter(Boolean);
}

/**
 * Delete a vault entry by ID.
 * @param {string} id
 */
export async function deleteEntry(id) {
  const db = await getDB();
  await db.delete('vault_entries', id);
}

/**
 * Export the raw encrypted vault as a JSON bundle.
 * The output is safe to back up — it's useless without the hardware key.
 *
 * @returns {Promise<string>} JSON string
 */
export async function exportVault() {
  const db = await getDB();
  const meta = await db.get('vault_meta', 'config');
  const entries = await db.getAll('vault_entries');
  return JSON.stringify({ meta, entries, exportedAt: new Date().toISOString() }, null, 2);
}
