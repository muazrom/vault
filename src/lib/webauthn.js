/**
 * webauthn.js
 *
 * WebAuthn registration and authentication with the PRF extension.
 *
 * The PRF (Pseudo-Random Function) extension causes the authenticator to
 * compute a deterministic 32-byte output tied to the credential and a salt.
 * We use this output as key material for HKDF → vault key.
 *
 * Browser support for PRF:
 *   Chrome 116+, Edge 116+, Firefox 119+, Safari 17+
 */

import { HKDF_SALT } from './crypto.js';

/**
 * Register a new passkey and get the PRF output for key derivation.
 *
 * @returns {Promise<{ credentialId: Uint8Array, prfOutput: ArrayBuffer }>}
 */
export async function registerPasskey() {
  const userId = crypto.getRandomValues(new Uint8Array(16));
  const challenge = crypto.getRandomValues(new Uint8Array(32));

  const credential = await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: {
        id: window.location.hostname,
        name: 'Vault',
      },
      user: {
        id: userId,
        name: 'vault-user',
        displayName: 'Vault User',
      },
      pubKeyCredParams: [
        { alg: -7,   type: 'public-key' }, // ES256
        { alg: -257, type: 'public-key' }, // RS256 (fallback)
      ],
      authenticatorSelection: {
        residentKey: 'preferred',
        userVerification: 'required',
      },
      extensions: {
        prf: {
          eval: {
            first: HKDF_SALT.buffer,
          },
        },
      },
    },
  });

  const prfResults = credential.getClientExtensionResults()?.prf;

  if (!prfResults?.results?.first) {
    throw new Error(
      'PRF extension not supported by this authenticator. ' +
      'Vault requires a FIDO2 authenticator that supports the PRF extension ' +
      '(YubiKey 5.2+, platform authenticators on Chrome 116+ / Safari 17+).'
    );
  }

  return {
    credentialId: new Uint8Array(credential.rawId),
    prfOutput: prfResults.results.first,
  };
}

/**
 * Authenticate with an existing passkey and get the PRF output.
 *
 * @param {Uint8Array} credentialId - The stored credential ID
 * @returns {Promise<ArrayBuffer>} prfOutput
 */
export async function authenticatePasskey(credentialId) {
  const challenge = crypto.getRandomValues(new Uint8Array(32));

  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge,
      allowCredentials: [
        {
          id: credentialId.buffer,
          type: 'public-key',
        },
      ],
      userVerification: 'required',
      extensions: {
        prf: {
          eval: {
            first: HKDF_SALT.buffer,
          },
        },
      },
    },
  });

  const prfResults = assertion.getClientExtensionResults()?.prf;

  if (!prfResults?.results?.first) {
    throw new Error('PRF extension output missing from authentication assertion.');
  }

  return prfResults.results.first;
}

/**
 * Check if WebAuthn and the PRF extension are likely available in this browser.
 * Note: actual PRF support can only be determined at credential creation time.
 *
 * @returns {boolean}
 */
export function isWebAuthnAvailable() {
  return (
    typeof window !== 'undefined' &&
    !!window.PublicKeyCredential &&
    !!navigator.credentials?.create &&
    !!navigator.credentials?.get
  );
}
