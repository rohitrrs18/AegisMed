/**
 * ============================================================================
 * Emergency Medical Vault — IndexedDB Storage
 * ============================================================================
 *
 * Stores:
 *   - The patient's encrypted vault (ciphertext + patient private CryptoKey)
 *   - The responder's identity keypair (public base64 + private CryptoKey)
 *
 * CryptoKey objects are structured-cloneable → stored natively by IndexedDB.
 * The plaintext medical record is NEVER stored — only ciphertext.
 * ============================================================================
 */

import { openDB, IDBPDatabase } from "idb";
import type { QRPayload } from "@/types";

/* ----------------------------- types ----------------------------- */

export interface VaultRecord {
  id: "primary";
  createdAt: number;
  patientPublicKey: string; // base64 SPKI
  patientPrivateKey: CryptoKey; // ECDH private key for re-derivation
  responderPublicKey: string; // base64 SPKI
  payload: QRPayload; // what goes into the QR / NFC tag
}

export interface ResponderRecord {
  id: "primary";
  createdAt: number;
  publicKeyBase64: string; // base64 SPKI
  privateKey: CryptoKey; // ECDH private key (extractable, for export)
}

/* ----------------------------- schema ----------------------------- */

const DB_NAME = "emv";
const DB_VERSION = 1;

interface EMVSchema {
  vault: {
    key: string;
    value: VaultRecord;
  };
  responder: {
    key: string;
    value: ResponderRecord;
  };
}

let dbPromise: Promise<IDBPDatabase<EMVSchema>> | null = null;

function getDb(): Promise<IDBPDatabase<EMVSchema>> {
  if (typeof window === "undefined") {
    throw new Error("db.ts can only be used in the browser.");
  }
  if (!dbPromise) {
    dbPromise = openDB<EMVSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("vault")) {
          db.createObjectStore("vault", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("responder")) {
          db.createObjectStore("responder", { keyPath: "id" });
        }
      },
    });
  }
  return dbPromise;
}

/* ----------------------------- vault ----------------------------- */

export async function saveVault(record: VaultRecord): Promise<void> {
  const db = await getDb();
  await db.put("vault", record);
}

export async function loadVault(): Promise<VaultRecord | null> {
  const db = await getDb();
  const rec = await db.get("vault", "primary");
  return rec ?? null;
}

export async function deleteVault(): Promise<void> {
  const db = await getDb();
  await db.delete("vault", "primary");
}

/* ----------------------------- responder ----------------------------- */

export async function saveResponder(record: ResponderRecord): Promise<void> {
  const db = await getDb();
  await db.put("responder", record);
}

export async function loadResponder(): Promise<ResponderRecord | null> {
  const db = await getDb();
  const rec = await db.get("responder", "primary");
  return rec ?? null;
}

export async function deleteResponder(): Promise<void> {
  const db = await getDb();
  await db.delete("responder", "primary");
}

/* ----------------------------- utilities ----------------------------- */

/**
 * Nukes everything. Used in dev tools / tests; not wired to a button
 * anywhere in the UI, but useful for demos.
 */
export async function wipeAll(): Promise<void> {
  const db = await getDb();
  await Promise.all([db.clear("vault"), db.clear("responder")]);
}