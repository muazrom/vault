/**
 * crypto.js
 *
 * All cryptographic operations via the Web Crypto API.
 * No third-party dependencies.
 *
 * Key flow:
 *   PRF output (from WebAuthn) → HKDF → AES-256-GCM CryptoKey
 *
 * The returned CryptoKey is non-extractable — it lives only in memory
 * and cannot be serialised or sent anywhere.
 */

// Fixed salt for HKDF. This is not secret; it's a domain separator.
// It ensures our derived key is scoped to Vault and won't collide with
// keys derived from the same PRF output for other purposes.
export const HKDF_SALT = new Uint8Array([
  0x56, 0x61, 0x75, 0x6c, 0x74, 0x2d, 0x76, 0x31,
  0x2d, 0x73, 0x61, 0x6c, 0x74, 0x00, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
]);

const INFO = new TextEncoder().encode('vault-aes-key-v1');

/**
 * Derive a non-extractable AES-256-GCM CryptoKey from WebAuthn PRF output.
 *
 * @param {ArrayBuffer} prfOutput - The 32-byte output from the PRF extension
 * @returns {Promise<CryptoKey>}
 */
export async function deriveVaultKey(prfOutput) {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    prfOutput,
    { name: 'HKDF' },
    false, // non-extractable
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: HKDF_SALT,
      info: INFO,
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false, // non-extractable — key never leaves memory
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypt a plaintext string with AES-256-GCM.
 *
 * @param {CryptoKey} key
 * @param {string} plaintext
 * @returns {Promise<{ iv: Uint8Array, ciphertext: Uint8Array }>}
 */
export async function encrypt(key, plaintext) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);

  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );

  return { iv, ciphertext: new Uint8Array(ciphertext) };
}

/**
 * Decrypt an AES-256-GCM ciphertext.
 *
 * @param {CryptoKey} key
 * @param {Uint8Array} iv
 * @param {Uint8Array} ciphertext
 * @returns {Promise<string>}
 */
export async function decrypt(key, iv, ciphertext) {
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );

  return new TextDecoder().decode(plaintext);
}

/**
 * Generate a cryptographically random password.
 *
 * @param {object} options
 * @param {number} options.length
 * @param {boolean} options.uppercase
 * @param {boolean} options.numbers
 * @param {boolean} options.symbols
 * @returns {string}
 */
export function generatePassword({ length = 24, uppercase = true, numbers = true, symbols = true } = {}) {
  let chars = 'abcdefghijklmnopqrstuvwxyz';
  if (uppercase) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (numbers)   chars += '0123456789';
  if (symbols)   chars += '!@#$%^&*()-_=+[]{}|;:,.<>?';

  const bytes = crypto.getRandomValues(new Uint8Array(length * 2));
  let result = '';
  for (let i = 0; i < bytes.length && result.length < length; i++) {
    const idx = bytes[i] % chars.length;
    // Reject indices that would bias toward lower values (rejection sampling)
    if (bytes[i] < Math.floor(256 / chars.length) * chars.length) {
      result += chars[idx];
    }
  }
  // Fallback if rejection sampling left us short
  while (result.length < length) {
    const b = crypto.getRandomValues(new Uint8Array(1))[0];
    if (b < Math.floor(256 / chars.length) * chars.length) {
      result += chars[b % chars.length];
    }
  }
  return result;
}

/**
 * Estimate password entropy in bits.
 *
 * @param {string} password
 * @returns {number}
 */
export function entropyBits(password) {
  let pool = 0;
  if (/[a-z]/.test(password)) pool += 26;
  if (/[A-Z]/.test(password)) pool += 26;
  if (/[0-9]/.test(password)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(password)) pool += 32;
  return pool > 0 ? Math.floor(password.length * Math.log2(pool)) : 0;
}
