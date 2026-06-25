# Vault — Architecture

## Overview

Vault is a single-page app with no backend. All cryptographic operations run in the browser via the Web Crypto API. The only persistent state is an encrypted blob in IndexedDB.

---

## Authentication flow

### Registration (first time)

```
1. User clicks "Set up Vault"
2. navigator.credentials.create() called with:
   - challenge: random 32 bytes from crypto.getRandomValues()
   - rp: { id: window.location.hostname, name: "Vault" }
   - user: { id: random, name: "vault-user" }
   - extensions: { prf: { eval: { first: HKDF_SALT } } }
3. Authenticator creates keypair, stores private key in hardware
4. PRF extension returns a 32-byte output bound to this credential + salt
5. That output → HKDF → 256-bit vault key
6. An empty vault is encrypted with this key and saved to IndexedDB
7. Credential ID saved to IndexedDB (not secret, used to find the right key later)
```

### Unlock (subsequent visits)

```
1. App loads, finds credential ID in IndexedDB
2. navigator.credentials.get() called with:
   - allowCredentials: [{ id: credentialId }]
   - extensions: { prf: { eval: { first: HKDF_SALT } } }
3. User touches hardware key / uses biometric
4. PRF output returned → HKDF → same 256-bit vault key
5. Encrypted vault blob decrypted in memory
6. Session begins; key lives only in a CryptoKey object (non-extractable)
```

---

## Cryptographic primitives

All implemented via `window.crypto.subtle` — no third-party crypto.

| Operation | Primitive | Parameters |
|---|---|---|
| Key derivation | HKDF | SHA-256, 32-byte salt, "vault-key" info label |
| Vault encryption | AES-GCM | 256-bit key, 96-bit random IV per operation |
| Entry encryption | AES-GCM | Same key, fresh IV per entry per save |
| Random generation | getRandomValues | Used for IVs, challenges, salt |

### Why AES-GCM over AES-CBC?

GCM provides authenticated encryption — it detects tampering without a separate HMAC. A corrupted or tampered ciphertext fails decryption with an explicit error rather than decrypting to garbage.

### Why PRF extension over storing a derived key?

The PRF (Pseudo-Random Function) extension to WebAuthn lets the authenticator compute a deterministic output tied to the credential — without the private key ever leaving the hardware. This means:
- No key material is ever stored on disk
- Re-deriving the key requires physical possession of the authenticator
- Even if IndexedDB is exfiltrated, the vault cannot be opened without the hardware

---

## Data model

### IndexedDB stores

```
vault_meta (keyPath: "id")
  { id: "config", credentialId: Uint8Array, createdAt: ISO string }

vault_entries (keyPath: "id")
  {
    id: string (uuid),
    iv: Uint8Array (12 bytes),
    ciphertext: Uint8Array,
    category: "password" | "note" | "apikey" | "card",
    updatedAt: ISO string
  }
```

Each entry's plaintext (before encryption):
```json
{
  "title": "GitHub",
  "username": "user@example.com",
  "password": "...",
  "url": "https://github.com",
  "notes": "",
  "totp": ""
}
```

### Why encrypt entries individually?

- A single bad entry doesn't corrupt the whole vault
- Future: selective sync / sharing of individual entries is possible
- Vault loads and renders without decrypting everything upfront

---

## Key lifecycle

```
Session start:   PRF output → HKDF → CryptoKey (non-extractable, in-memory)
During session:  CryptoKey passed to encrypt/decrypt; never serialised
Lock vault:      CryptoKey reference set to null; GC cleans up
Tab close:       Same — no persistence
```

The vault key NEVER touches:
- localStorage
- sessionStorage  
- Any network request
- The DOM

---

## Threat model

| Threat | Mitigation |
|---|---|
| Someone steals your device | Vault key requires hardware authenticator; disk holds only ciphertext |
| XSS attack | CryptoKey is non-extractable; attacker can trigger decrypt but can't exfiltrate the key |
| Phishing / credential theft | WebAuthn is origin-bound; passkeys don't work on fake domains |
| Network interception | No network traffic; fully offline |
| Server breach | No server |
| Brute-force | No password to brute-force; key is hardware-bound |

**Out of scope (document separately if needed):**
- Malicious browser extensions with full page access
- Compromised OS / keylogger
- Physical coercion

---

## Tech stack decisions

### React + Vite (not Next.js)

No SSR needed. Static export. Vite gives sub-second HMR and produces smaller bundles than CRA. Next.js would add complexity with no benefit for a fully client-side app.

### No crypto library (no libsodium, no tweetnacl)

Web Crypto API covers everything needed (AES-GCM, HKDF, random bytes). Avoiding a third-party crypto library means one fewer supply-chain risk and a smaller bundle.

### IndexedDB via `idb` wrapper

Raw IndexedDB is callback-heavy. The `idb` package (4 KB) provides a clean Promise-based API without adding abstraction layers that obscure what's happening.

### Tailwind CSS

No design system needed. Tailwind produces a small, purged CSS file in production. The design is intentionally minimal — strong contrast, monospace accents, no decoration.

---

## Future considerations

- **Vault export:** Encrypt the full vault blob with a one-time export passphrase (PBKDF2 → AES-GCM) for backup/migration
- **TOTP:** Add time-based OTP generation (RFC 6238) as a field type
- **Multiple vaults:** Separate IndexedDB databases per origin
- **Browser extension:** WebExtension with the same core `lib/` — autofill via content scripts
