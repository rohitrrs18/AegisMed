/**
 * ============================================================================
 * Emergency Medical Vault — Shared Types
 * ============================================================================
 */

/* ----------------------------- medical record ----------------------------- */

/**
 * The patient's plaintext medical record.
 * This is what gets encrypted with AES-256-GCM and NEVER stored in the clear.
 */
export interface MedicalRecord {
  /** Full name */
  name: string;
  /** Date of birth (ISO yyyy-mm-dd). Optional. */
  dob?: string;
  /** Blood type: A+, A-, B+, B-, AB+, AB-, O+, O- */
  bloodType: string;
  /** Known allergies (e.g., "Penicillin") */
  allergies: string[];
  /** Chronic conditions (e.g., "Diabetes", "Epilepsy") */
  conditions: string[];
  /** Current medications as free text */
  medications?: string;
  /** Emergency contact (phone number or "Name +1 555…") */
  emergencyContact?: string;
  /** Free-text notes for first responders */
  notes?: string;
}

/* ----------------------------- QR payload ----------------------------- */

/**
 * The compact, ciphertext-only payload encoded into the QR / NFC.
 *
 * Short keys keep the QR small enough to scan reliably.
 *
 *   v     = payload version
 *   pub   = patient ECDH public key (base64 SPKI)
 *   iv    = AES-GCM IV (base64, 12 bytes)
 *   ct    = AES-GCM ciphertext + auth tag (base64)
 *   nonce = optional random UUID to make the QR bytes "refreshable"
 */
export interface QRPayload {
  v: number;
  pub: string;
  iv: string;
  ct: string;
  nonce?: string;
}

/* ----------------------------- helpers ----------------------------- */

export type BloodType =
  | "A+"
  | "A-"
  | "B+"
  | "B-"
  | "AB+"
  | "AB-"
  | "O+"
  | "O-";

/**
 * Type guard: is this a valid MedicalRecord object?
 * Useful if you ever need to validate decrypted data more strictly.
 */
export function isMedicalRecord(x: unknown): x is MedicalRecord {
  if (!x || typeof x !== "object") return false;
  const r = x as Record<string, unknown>;
  return (
    typeof r.name === "string" &&
    typeof r.bloodType === "string" &&
    Array.isArray(r.allergies) &&
    Array.isArray(r.conditions)
  );
}

/**
 * Type guard: is this a valid QRPayload object?
 * Mirrors the validation logic in lib/qr.ts (parsePayload),
 * useful when accepting raw objects from NFC or manual paste.
 */
export function isQRPayload(x: unknown): x is QRPayload {
  if (!x || typeof x !== "object") return false;
  const p = x as Record<string, unknown>;
  return (
    typeof p.v === "number" &&
    typeof p.pub === "string" &&
    typeof p.iv === "string" &&
    typeof p.ct === "string" &&
    (p.nonce === undefined || typeof p.nonce === "string")
  );
}