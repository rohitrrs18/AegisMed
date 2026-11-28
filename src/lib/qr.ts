/**
 * ============================================================================
 * Emergency Medical Vault — QR Payload Helpers
 * ============================================================================
 *
 * Responsibilities:
 *   - Build the compact QR payload object from encryption outputs
 *   - Parse + validate a scanned payload string
 *   - Render a payload to a canvas (used by QRDisplay)
 *
 * Payload shape (versioned, forward-compatible):
 *   {
 *     v: 1,
 *     pub: <base64 SPKI patient public key>,
 *     iv:  <base64 12-byte IV>,
 *     ct:  <base64 ciphertext + GCM auth tag>,
 *     nonce?: <uuid, optional — makes the QR bytes refreshable>
 *   }
 * ============================================================================
 */

import QRCode from "qrcode";
import type { QRPayload } from "@/types";

/** Short keys in the QR keep it small enough to scan reliably. */
const PAYLOAD_VERSION = 1;

/* ----------------------------- build ----------------------------- */

export interface BuildPayloadInput {
  version?: number;
  patientPublicKey: string;
  iv: string;
  ciphertext: string;
  nonce?: string;
}

export function buildPayload(input: BuildPayloadInput): QRPayload {
  const payload: QRPayload = {
    v: input.version ?? PAYLOAD_VERSION,
    pub: input.patientPublicKey,
    iv: input.iv,
    ct: input.ciphertext,
  };
  if (input.nonce) payload.nonce = input.nonce;
  return payload;
}

/* ----------------------------- serialize / parse ----------------------------- */

/**
 * Serializes the payload to the string that gets encoded into the QR.
 * We use JSON — compact enough, human-debuggable, no external deps.
 */
export function serializePayload(payload: QRPayload): string {
  return JSON.stringify(payload);
}

/**
 * Parses + validates a scanned QR string into a typed QRPayload.
 * Throws descriptive errors so the /scan page can show them.
 */
export function parsePayload(raw: string): QRPayload {
  let obj: unknown;
  try {
    obj = JSON.parse(raw);
  } catch {
    throw new Error("QR is not a valid Emergency Medical Vault code.");
  }

  if (typeof obj !== "object" || obj === null) {
    throw new Error("QR payload is not an object.");
  }

  const p = obj as Record<string, unknown>;

  if (typeof p.v !== "number") throw new Error("Missing payload version (v).");
  if (p.v !== PAYLOAD_VERSION) {
    throw new Error(
      `Unsupported payload version ${p.v}. Expected ${PAYLOAD_VERSION}.`
    );
  }

  if (typeof p.pub !== "string" || !p.pub.trim()) {
    throw new Error("Missing patient public key (pub).");
  }
  if (typeof p.iv !== "string" || !p.iv.trim()) {
    throw new Error("Missing IV (iv).");
  }
  if (typeof p.ct !== "string" || !p.ct.trim()) {
    throw new Error("Missing ciphertext (ct).");
  }

  // Basic base64 sanity check
  for (const [name, value] of [
    ["pub", p.pub],
    ["iv", p.iv],
    ["ct", p.ct],
  ] as const) {
    try {
      atob(value as string);
    } catch {
      throw new Error(`Field "${name}" is not valid base64.`);
    }
  }

  const payload: QRPayload = {
    v: p.v,
    pub: p.pub as string,
    iv: p.iv as string,
    ct: p.ct as string,
  };
  if (typeof p.nonce === "string") payload.nonce = p.nonce;
  return payload;
}

/* ----------------------------- rendering ----------------------------- */

/**
 * Renders a payload to a canvas element.
 * High error correction (H) so the QR survives scratches / reflections.
 */
export async function renderQrToCanvas(
  canvas: HTMLCanvasElement,
  payload: QRPayload,
  size = 240
): Promise<void> {
  const text = serializePayload(payload);
  await QRCode.toCanvas(canvas, text, {
    width: size,
    margin: 1,
    errorCorrectionLevel: "H", // 30% damage tolerance
    color: {
      dark: "#020617", // near-black on white = best scannability
      light: "#ffffff",
    },
  });
}

/**
 * Renders a payload to a data URL (for download / share).
 */
export async function renderQrToDataUrl(
  payload: QRPayload,
  size = 512
): Promise<string> {
  const text = serializePayload(payload);
  return QRCode.toDataURL(text, {
    width: size,
    margin: 1,
    errorCorrectionLevel: "H",
    color: { dark: "#020617", light: "#ffffff" },
  });
}