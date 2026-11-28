/**
 * ============================================================================
 * Emergency Medical Vault — WebNFC Helpers
 * ============================================================================
 *
 * WebNFC is available in Chrome/Edge on Android (and Chrome on desktop
 * behind a flag). Safari/iOS do not support it. All functions gracefully
 * degrade — callers should use `canNfc()` to gate UI.
 *
 * The payload we write is the same compact JSON string as the QR, so a
 * responder can read it with any NDEF JSON reader OR by pasting into /scan.
 * ============================================================================
 */

import type { QRPayload } from "@/types";
import { serializePayload } from "./qr";

/* ----------------------------- types ----------------------------- */

// WebNFC is not in the default TS lib; define the minimal surface we use.
interface NDEFRecordInit {
  recordType: string;
  mediaType?: string;
  id?: string;
  encoding?: string;
  lang?: string;
  data?: BufferSource | string;
}

interface NDEFMessageInit {
  records: NDEFRecordInit[];
}

interface NDEFReadingEvent extends Event {
  message: {
    records: Array<{
      recordType: string;
      mediaType?: string;
      data?: DataView;
      encoding?: string;
      toRecords?: () => Array<{ recordType: string; data?: DataView; encoding?: string }>;
    }>;
  };
}

interface NDEFReaderLike {
  scan: (options?: { signal?: AbortSignal }) => Promise<void>;
  write: (message: NDEFMessageInit, options?: { signal?: AbortSignal }) => Promise<void>;
  onreading: ((event: NDEFReadingEvent) => void) | null;
  onreadingerror: ((event: Event) => void) | null;
}

interface NDEFReaderConstructor {
  new (): NDEFReaderLike;
}

/* ----------------------------- feature detection ----------------------------- */

/**
 * Returns true if WebNFC is available on this device/browser.
 * Must be called client-side (after mount).
 */
export function canNfc(): boolean {
  if (typeof window === "undefined") return false;
  return "NDEFReader" in window;
}

function getNDEFReader(): NDEFReaderLike {
  const Ctor = (window as unknown as { NDEFReader?: NDEFReaderConstructor })
    .NDEFReader;
  if (!Ctor) {
    throw new Error("WebNFC is not supported on this device.");
  }
  return new Ctor();
}

/* ----------------------------- write ----------------------------- */

/**
 * Writes the vault payload to a physical NFC tag.
 * Prompts the user to tap their phone to the tag.
 *
 * Returns `true` on success, `false` if the user cancelled (AbortError).
 * Throws on other errors (unsupported, permission denied, etc.).
 */
export async function writeNfcPayload(
  payload: QRPayload,
  timeoutMs = 20_000
): Promise<boolean> {
  if (!canNfc()) {
    throw new Error("WebNFC is not supported on this device.");
  }

  const reader = getNDEFReader();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const json = serializePayload(payload);
    await reader.write(
      {
        records: [
          {
            recordType: "mime",
            mediaType: "application/vnd.emv.vault+json",
            data: new TextEncoder().encode(json),
          },
          // Also include a plain text record so any generic NDEF reader
          // can at least show the raw payload string.
          {
            recordType: "text",
            encoding: "utf-8",
            lang: "en",
            data: json,
          },
        ],
      },
      { signal: controller.signal }
    );
    return true;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return false; // user cancelled / timed out
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/* ----------------------------- read ----------------------------- */

export interface NfcReadResult {
  payload: QRPayload | null;
  rawText: string | null;
}

/**
 * Listens for the first NFC tag tap and extracts our payload if present.
 * Resolves when a tag is read, rejects on timeout / error.
 *
 * Useful if you want to add a "Read NFC" flow (e.g., a responder with an
 * NFC-enabled phone taps the patient's sticker instead of scanning a QR).
 */
export async function readNfcPayload(
  timeoutMs = 30_000
): Promise<NfcReadResult> {
  if (!canNfc()) {
    throw new Error("WebNFC is not supported on this device.");
  }

  const reader = getNDEFReader();
  const controller = new AbortController();

  return new Promise<NfcReadResult>((resolve, reject) => {
    const timer = setTimeout(() => {
      controller.abort();
      reject(new Error("NFC read timed out."));
    }, timeoutMs);

    reader.onreadingerror = () => {
      clearTimeout(timer);
      controller.abort();
      reject(new Error("Could not read NFC tag. Try again."));
    };

    reader.onreading = (event) => {
      clearTimeout(timer);
      controller.abort();

      let payload: QRPayload | null = null;
      let rawText: string | null = null;

      for (const record of event.message.records) {
        try {
          if (
            record.recordType === "mime" &&
            record.mediaType === "application/vnd.emv.vault+json" &&
            record.data
          ) {
            const decoded = new TextDecoder().decode(record.data);
            rawText = decoded;
            try {
              payload = JSON.parse(decoded) as QRPayload;
            } catch {
              /* leave payload null */
            }
            break;
          }

          if (record.recordType === "text" && record.data) {
            const encoding = record.encoding ?? "utf-8";
            const decoded = new TextDecoder(encoding).decode(record.data);
            rawText = decoded;
            try {
              const obj = JSON.parse(decoded);
              if (obj && typeof obj === "object" && "v" in obj) {
                payload = obj as QRPayload;
              }
            } catch {
              /* leave payload null */
            }
          }
        } catch (err) {
          console.warn("[NFC] Failed to parse record:", err);
        }
      }

      resolve({ payload, rawText });
    };

    reader.scan({ signal: controller.signal }).catch((err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

/* ----------------------------- shared helpers ----------------------------- */

/**
 * Convenience: returns a human label for the current NFC capability.
 */
export function nfcStatusLabel(): string {
  if (typeof window === "undefined") return "NFC";
  if (canNfc()) return "NFC";
  // iOS Safari and most desktop browsers
  return "No NFC";
}