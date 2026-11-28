/**
 * ============================================================================
 * Emergency Medical Vault — Cryptographic Core
 * ============================================================================
 */

import type { MedicalRecord, QRPayload } from "@/types";

const ECDH_PARAMS: EcKeyGenParams = {
  name: "ECDH",
  namedCurve: "P-256",
};

const HKDF_SALT = new TextEncoder().encode("EMV-HKDF-SALT-v1");
const HKDF_INFO = new TextEncoder().encode("EMV-AES-256-GCM-KEY-v1");
const AES_PARAMS: AesKeyGenParams = { name: "AES-GCM", length: 256 };
const AES_IV_BYTES = 12;

/* ----------------------------- base64 utils ----------------------------- */

export function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/* ----------------------------- key generation ----------------------------- */

export async function generateEcdhKeypair(options?: {
  extractable?: boolean;
}): Promise<CryptoKeyPair> {
  const extractable = options?.extractable ?? true;
  return crypto.subtle.generateKey(ECDH_PARAMS, extractable, [
    "deriveBits",
    "deriveKey",
  ]) as Promise<CryptoKeyPair>;
}

export async function generateResponderKeypair(): Promise<{
  publicKeyBase64: string;
  privateKey: CryptoKey;
}> {
  const pair = await generateEcdhKeypair({ extractable: true });
  const spki = await crypto.subtle.exportKey("spki", pair.publicKey);
  const publicKeyBase64 = arrayBufferToBase64(spki);

  return { publicKeyBase64, privateKey: pair.privateKey };
}

export async function importPublicKey(base64: string): Promise<CryptoKey> {
  const raw = base64ToArrayBuffer(base64.trim());
  return crypto.subtle.importKey("spki", raw, ECDH_PARAMS, true, []);
}

/* ----------------------------- key derivation ----------------------------- */

export async function deriveSharedAesKey(
  myPrivateKey: CryptoKey,
  theirPublicKeyBase64: string
): Promise<CryptoKey> {
  const theirPublicKey = await importPublicKey(theirPublicKeyBase64);

  const sharedBits = await crypto.subtle.deriveBits(
    { name: "ECDH", public: theirPublicKey },
    myPrivateKey,
    256
  );

  const hkdfBase = await crypto.subtle.importKey(
    "raw",
    sharedBits,
    "HKDF",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: HKDF_SALT,
      info: HKDF_INFO,
    },
    hkdfBase,
    AES_PARAMS,
    false,
    ["encrypt", "decrypt"]
  );
}

/* ----------------------------- EXPLICIT API ----------------------------- */

/**
 * PATIENT SIDE: Used during registration.
 * Generates the patient keypair AND derives the AES key.
 */
export async function createPatientVault(responderPubBase64: string): Promise<{
  patientPrivateKey: CryptoKey;
  patientPublicKeyBase64: string;
  aesKey: CryptoKey;
}> {
  const patientPair = await generateEcdhKeypair({ extractable: true });
  const aesKey = await deriveSharedAesKey(
    patientPair.privateKey,
    responderPubBase64
  );
  const spki = await crypto.subtle.exportKey("spki", patientPair.publicKey);

  return {
    patientPrivateKey: patientPair.privateKey,
    patientPublicKeyBase64: arrayBufferToBase64(spki),
    aesKey,
  };
}

/**
 * RESPONDER SIDE: Used during a scan.
 * Derives the AES key from their private key and the patient's public key.
 */
export async function deriveAesKeyForScan(
  responderPrivateKey: CryptoKey,
  patientPublicKeyBase64: string
): Promise<CryptoKey> {
  return deriveSharedAesKey(responderPrivateKey, patientPublicKeyBase64);
}

/* ----------------------------- encrypt / decrypt ----------------------------- */

export async function encryptRecord(
  record: MedicalRecord,
  aesKey: CryptoKey
): Promise<{ ivBase64: string; ciphertextBase64: string }> {
  const plaintext = new TextEncoder().encode(JSON.stringify(record));
  const iv = crypto.getRandomValues(new Uint8Array(AES_IV_BYTES));

  const ct = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, tagLength: 128 },
    aesKey,
    plaintext
  );

  return {
    ivBase64: arrayBufferToBase64(iv.buffer),
    ciphertextBase64: arrayBufferToBase64(ct),
  };
}

export async function decryptRecord(
  payload: QRPayload,
  aesKey: CryptoKey
): Promise<MedicalRecord> {
  const iv = new Uint8Array(base64ToArrayBuffer(payload.iv));
  const ct = base64ToArrayBuffer(payload.ct);

  let plaintextBuf: ArrayBuffer;
  try {
    plaintextBuf = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv, tagLength: 128 },
      aesKey,
      ct
    );
  } catch {
    throw new Error(
      "Decryption failed — wrong responder key or tampered QR payload."
    );
  }

  const json = new TextDecoder().decode(plaintextBuf);
  return JSON.parse(json) as MedicalRecord;
}