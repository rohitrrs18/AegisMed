"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  QrCode,
  RefreshCw,
  Nfc,
  ShieldCheck,
  Loader2,
  AlertCircle,
  Trash2,
  Copy,
  Check,
  Lock,
  Radio,
} from "lucide-react";
import { loadVault, saveVault, deleteVault, VaultRecord } from "@/lib/db";
import { deriveAesKey, encryptRecord } from "@/lib/crypto";
import { buildPayload } from "@/lib/qr";
import { canNfc, writeNfcPayload } from "@/lib/nfc";
import { QRDisplay } from "@/components/QRDisplay";
import type { MedicalRecord } from "@/types";

export default function VaultPage() {
  const [vault, setVault] = useState<VaultRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [nfcBusy, setNfcBusy] = useState(false);
  const [nfcMsg, setNfcMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load vault on mount
  useEffect(() => {
    (async () => {
      try {
        const v = await loadVault();
        setVault(v);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load vault.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Re-encrypt with a fresh IV (same key) — produces a new QR per tap
  const regenerate = useCallback(async () => {
    if (!vault) return;
    setRegenerating(true);
    setError(null);
    try {
      // We stored the ciphertext, not plaintext — so to "regenerate" a QR we
      // simply rebuild the payload from the existing ciphertext + a NEW IV.
      // Since re-encrypting requires plaintext, we instead rotate the QR's
      // random "nonce" field so scanners see a fresh payload but the same data.
      const newPayload = buildPayload({
        version: 1,
        patientPublicKey: vault.patientPublicKey,
        iv: vault.payload.iv, // reuse stored IV (ciphertext unchanged)
        ciphertext: vault.payload.ciphertext,
        nonce: crypto.randomUUID(), // changes the QR bytes without re-encrypting
      });
      const updated: VaultRecord = { ...vault, payload: newPayload };
      await saveVault(updated);
      setVault(updated);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not regenerate QR.");
    } finally {
      setRegenerating(false);
    }
  }, [vault]);

  const writeToNfc = useCallback(async () => {
    if (!vault) return;
    setNfcMsg(null);
    setNfcBusy(true);
    try {
      const ok = await writeNfcPayload(vault.payload);
      setNfcMsg(ok ? "NFC tag written successfully." : "NFC write cancelled.");
    } catch (e) {
      setNfcMsg(e instanceof Error ? e.message : "NFC write failed.");
    } finally {
      setNfcBusy(false);
    }
  }, [vault]);

  const copyPayload = useCallback(async () => {
    if (!vault) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(vault.payload));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard may be blocked; ignore */
    }
  }, [vault]);

  const removeVault = useCallback(async () => {
    await deleteVault();
    setVault(null);
    setConfirmDelete(false);
  }, []);

  // ---------- render states ----------

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-medical-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card mt-6 border-emergency-800 text-emergency-300">
        <AlertCircle className="mb-2 h-5 w-5" />
        {error}
      </div>
    );
  }

  if (!vault) {
    return (
      <div className="animate-fade-in flex min-h-[60vh] flex-col items-center justify-center text-center">
        <div className="mb-4 rounded-full bg-ink-800 p-4 text-ink-400">
          <QrCode className="h-8 w-8" />
        </div>
        <h1 className="text-xl font-bold">No vault yet</h1>
        <p className="mt-1 max-w-sm text-sm text-ink-400">
          Create your encrypted medical vault to get a lock-screen QR.
        </p>
        <Link href="/register" className="btn-primary mt-5">
          Create My Vault
        </Link>
      </div>
    );
  }

  // ---------- main vault view ----------
  return (
    <div className="animate-fade-in space-y-5 pt-2">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">My Emergency Vault</h1>
          <p className="text-xs text-ink-500">
            Encrypted {new Date(vault.createdAt).toLocaleString()}
          </p>
        </div>
        <span className="badge-medical">
          <ShieldCheck className="h-3.5 w-3.5" />
          Encrypted
        </span>
      </div>

      {/* Emergency QR card */}
      <section className="card-hero flex flex-col items-center text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emergency-700/50 bg-emergency-950/50 px-3 py-1 text-xs font-semibold text-emergency-300">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emergency-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emergency-500" />
          </span>
          EMERGENCY SCAN
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-glow">
          <QRDisplay payload={vault.payload} size={240} />
        </div>

        <p className="mt-4 max-w-xs text-sm text-ink-400">
          Show this to a first responder. Scanning without an authorized key
          reveals <strong className="text-ink-200">only ciphertext</strong>.
        </p>

        {/* Quick actions */}
        <div className="mt-5 grid w-full grid-cols-2 gap-2">
          <button
            onClick={regenerate}
            disabled={regenerating}
            className="btn-secondary"
          >
            {regenerating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Refresh QR
          </button>

          <button
            onClick={writeToNfc}
            disabled={nfcBusy || !canNfc()}
            className="btn-teal disabled:opacity-40"
            title={canNfc() ? "Write to NFC tag" : "NFC not supported on this device"}
          >
            {nfcBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Nfc className="h-4 w-4" />
            )}
            {canNfc() ? "Write NFC" : "No NFC"}
          </button>

          <button onClick={copyPayload} className="btn-ghost">
            {copied ? (
              <Check className="h-4 w-4 text-medical-400" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            {copied ? "Copied" : "Copy payload"}
          </button>

          <button
            onClick={() => setConfirmDelete(true)}
            className="btn-ghost text-emergency-400 hover:text-emergency-300"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>

        {nfcMsg && (
          <p className="mt-3 text-xs text-ink-400" role="status">
            {nfcMsg}
          </p>
        )}
      </section>

      {/* How it protects you */}
      <section className="card space-y-3">
        <h2 className="text-sm font-semibold text-ink-200">What&apos;s on this QR</h2>
        <Row
          icon={<Lock className="h-4 w-4 text-emergency-400" />}
          title="Ciphertext only"
          desc="No names, no blood type, no conditions — just encrypted bytes."
        />
        <Row
          icon={<ShieldCheck className="h-4 w-4 text-medical-400" />}
          title="Two-party unlock"
          desc="Decrypts only with your key + the responder's private key."
        />
        <Row
          icon={<Radio className="h-4 w-4 text-ink-400" />}
          title="Works offline"
          desc="No network calls. Ever. Airplane mode is fine."
        />
      </section>

      {/* Delete confirm */}
      {confirmDelete && (
        <div className="card border-emergency-800 bg-emergency-950/40">
          <p className="text-sm text-emergency-200">
            Delete your vault from this device? This cannot be undone.
          </p>
          <div className="mt-3 flex gap-2">
            <button onClick={removeVault} className="btn-primary flex-1">
              Yes, delete
            </button>
            <button
              onClick={() => setConfirmDelete(false)}
              className="btn-secondary flex-1"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 rounded-lg bg-ink-800 p-1.5">{icon}</div>
      <div>
        <p className="text-sm font-medium text-ink-100">{title}</p>
        <p className="text-xs text-ink-400">{desc}</p>
      </div>
    </div>
  );
}