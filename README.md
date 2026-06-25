# Vault

A zero-knowledge password manager and encrypted vault for the browser. No master password. No cloud. Access is granted by your hardware key, fingerprint, or device passkey — nothing else.

## How it works

Vault uses the **WebAuthn API** to authenticate you via a biometric or hardware credential (YubiKey, Touch ID, Face ID, Windows Hello). From that credential, a deterministic encryption key is derived using HKDF, which unlocks your locally-stored AES-256-GCM encrypted vault. If the credential doesn't match, the vault never opens — not even partially.

```
[Biometric / Hardware Key]
        ↓  WebAuthn assertion
[Credential ID + PRF extension]
        ↓  HKDF-SHA256
[256-bit vault key]
        ↓  AES-256-GCM
[Encrypted vault blob]  ←→  localStorage / IndexedDB
```

Everything stays on your device. Vault never phones home.

## Features

- **Passkey / hardware key unlock** — WebAuthn (FIDO2) with PRF extension for key derivation
- **AES-256-GCM encryption** — every vault entry is individually encrypted
- **Zero-knowledge** — the plaintext never touches disk or a server
- **Password generator** — configurable length, symbols, entropy display
- **Vault categories** — passwords, secure notes, API keys, card details
- **Import / export** — encrypted JSON bundle you control
- **Offline-first** — works with no internet connection after first load

## Technology Stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | React + Vite | Fast, minimal bundle |
| Auth | WebAuthn (FIDO2) | Hardware-bound credentials |
| Key derivation | HKDF via WebCrypto | Built into every modern browser |
| Encryption | AES-256-GCM via WebCrypto | No third-party crypto libs |
| Storage | IndexedDB (idb) | Structured, async, large capacity |
| Styling | Tailwind CSS | Utility-first, small final CSS |

## Browser Support

WebAuthn PRF extension (used for key derivation) requires:
- Chrome 116+ / Edge 116+
- Firefox 119+
- Safari 17+ (Touch ID / Face ID on Apple devices)

## Getting Started

### Prerequisites
- Node.js 20+
- A FIDO2-capable authenticator (YubiKey 5+, platform authenticator, or any passkey-compatible device)

### Install & run

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

> **Note:** WebAuthn requires a secure context. The dev server runs over HTTP on localhost, which browsers treat as secure. For any other host, you'll need HTTPS.

### Build for production

```bash
npm run build
npm run preview
```

The output in `/dist` is a fully static site — host it anywhere (GitHub Pages, Cloudflare Pages, your own server).

## Project Structure

```
/src
  /lib
    crypto.js       — Key derivation (HKDF) and AES-256-GCM encrypt/decrypt
    webauthn.js     — Registration and authentication flows
    vault.js        — Vault read/write on top of IndexedDB
  /hooks
    useVault.js     — React hook: vault state and operations
    useWebAuthn.js  — React hook: passkey registration and login
  /components
    UnlockScreen.jsx
    VaultEntry.jsx
    EntryForm.jsx
    PasswordGenerator.jsx
  /pages
    App.jsx
```

## Security notes

- The PRF extension output is used as HKDF input material — it is never stored.
- Vault entries are encrypted individually so a single corrupted entry doesn't break the entire vault.
- The vault key exists in memory only for the duration of the session; it is zeroed when the tab is closed or the vault is locked.
- For threat models that include physical device access, pair Vault with full-disk encryption (FileVault, BitLocker, LUKS).

## License

MIT
