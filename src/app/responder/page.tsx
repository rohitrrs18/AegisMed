"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  KeyRound,
  Loader2,
  Copy,
  Check,
  ShieldCheck,
  AlertTriangle,
  Download,
  Upload,
  Trash2,
  RefreshCw,
  ArrowLeft,
  Info,
  BadgeCheck,
  Fingerprint,
  Lock,
  Smartphone,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { generateResponderKeypair } from "@/lib/crypto";
import {
  loadResponder,
  saveResponder,
  deleteResponder,
  ResponderRecord,
} from "@/lib/db";

export default function ResponderPage() {
  const [responder, setResponder] = useState<ResponderRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [importText, setImportText] = useState("");
  const [importOpen, setImportOpen] = useState(false);

  useEffect(() => {
    loadResponder()
      .then(setResponder)
      .finally(() => setLoading(false));
  }, []);

  const generate = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const { publicKeyBase64, privateKey } = await generateResponderKeypair();
      const rec: ResponderRecord = {
        id: "primary",
        createdAt: Date.now(),
        publicKeyBase64,
        privateKey,
      };
      await saveResponder(rec);
      setResponder(rec);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to generate key.");
    } finally {
      setBusy(false);
    }
  }, []);

  const copyPub = useCallback(async () => {
    if (!responder) return;
    try {
      await navigator.clipboard.writeText(responder.publicKeyBase64);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  }, [responder]);

  const exportKey = useCallback(async () => {
    if (!responder) return;
    try {
      const jwk = await crypto.subtle.exportKey("jwk", responder.privateKey);
      const blob = new Blob(
        [
          JSON.stringify(
            {
              type: "EMV_RESPONDER_KEY",
              version: 1,
              createdAt: responder.createdAt,
              publicKeyBase64: responder.publicKeyBase64,
              privateKeyJwk: jwk,
            },
            null,
            2
          ),
        ],
        { type: "application/json" }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `responder-key-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed.");
    }
  }, [responder]);

  const importKey = useCallback(async () => {
    setError(null);
    setBusy(true);
    try {
      const parsed = JSON.parse(importText);
      if (parsed.type !== "EMV_RESPONDER_KEY") {
        throw new Error("Not a responder key file.");
      }
      const privateKey = await crypto.subtle.importKey(
        "jwk",
        parsed.privateKeyJwk,
        { name: "ECDH", namedCurve: "P-256" },
        true,
        ["deriveBits"]
      );
      const rec: ResponderRecord = {
        id: "primary",
        createdAt: parsed.createdAt ?? Date.now(),
        publicKeyBase64: parsed.publicKeyBase64,
        privateKey,
      };
      await saveResponder(rec);
      setResponder(rec);
      setImportText("");
      setImportOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed. Invalid JSON?");
    } finally {
      setBusy(false);
    }
  }, [importText]);

  const remove = useCallback(async () => {
    await deleteResponder();
    setResponder(null);
    setConfirmDelete(false);
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-7 w-7 animate-spin text-medical-400" />
          <p className="text-xs font-medium text-ink-500">Loading identity…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6 pt-2">
      {/* Header */}
      <div>
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 -ml-2 text-sm text-ink-400 transition-colors hover:bg-ink-800/50 hover:text-ink-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink-50">
              Responder Identity
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-400">
              Your cryptographic key identifies you as an authorized first
              responder. Patients paste your{" "}
              <strong className="text-ink-200">public key</strong> into their
              vault.
            </p>
          </div>
          <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-emergency-800/60 bg-emergency-950/40 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-emergency-300 sm:flex">
            <ShieldCheck className="h-3 w-3" />
            E2E Encrypted
          </span>
        </div>
      </div>

      {/* No key yet — Onboarding */}
      {!responder && (
        <section className="card space-y-4">
          <div className="relative overflow-hidden rounded-2xl border border-dashed border-ink-700/80 bg-gradient-to-br from-ink-900/60 to-ink-950/60 p-8 text-center">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(20,184,166,0.08),transparent_70%)]" />
            <div className="relative">
              <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-ink-800 to-ink-900 ring-1 ring-white/5">
                <Fingerprint className="h-8 w-8 text-ink-500" />
              </div>
              <p className="text-sm font-semibold text-ink-200">
                No responder key on this device
              </p>
              <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-ink-500">
                Generate a new keypair to begin decrypting patient vaults in
                emergencies.
              </p>
            </div>
          </div>

          <button
            onClick={generate}
            disabled={busy}
            className="btn-teal w-full py-4 text-sm font-semibold"
          >
            {busy ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Sparkles className="h-5 w-5" />
            )}
            Generate Responder Keypair
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-ink-800" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-ink-950 px-3 text-[10px] font-medium uppercase tracking-widest text-ink-600">
                or
              </span>
            </div>
          </div>

          <button
            onClick={() => setImportOpen((o) => !o)}
            className="btn-ghost w-full"
          >
            <Upload className="h-4 w-4" />
            Import existing key
          </button>

          {importOpen && (
            <div className="animate-fade-in space-y-2 rounded-xl border border-ink-800 bg-ink-900/40 p-3">
              <label className="label">Paste key JSON</label>
              <textarea
                className="input mono min-h-[120px] resize-none text-xs"
                placeholder="Paste responder-key JSON here…"
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                spellCheck={false}
              />
              <button
                onClick={importKey}
                disabled={!importText.trim() || busy}
                className="btn-secondary w-full"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                Import key
              </button>
            </div>
          )}
        </section>
      )}

      {/* Key exists */}
      {responder && (
        <>
          {/* Active status */}
          <section className="card relative overflow-hidden border-medical-900/50">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-medical-500/40 to-transparent" />
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-medical-950/60 ring-1 ring-medical-800/40">
                  <BadgeCheck className="h-5 w-5 text-medical-400" />
                  <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-medical-400 opacity-60" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-medical-400 ring-2 ring-ink-950" />
                  </span>
                </span>
                <div>
                  <p className="text-sm font-semibold text-medical-300">
                    Responder key active
                  </p>
                  <p className="text-[11px] text-ink-500">
                    Created{" "}
                    {new Date(responder.createdAt).toLocaleDateString(
                      undefined,
                      { month: "short", day: "numeric", year: "numeric" }
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <label className="label mb-0">Public key</label>
                <span className="text-[10px] font-medium uppercase tracking-wider text-ink-600">
                  Share with patients
                </span>
              </div>
              <div className="relative">
                <pre className="mono max-h-32 overflow-auto whitespace-pre-wrap break-all rounded-xl border border-ink-700/80 bg-ink-950/80 p-3 pr-12 text-[11px] leading-relaxed text-ink-300">
{responder.publicKeyBase64}
                </pre>
                <button
                  onClick={copyPub}
                  className="absolute right-2 top-2 rounded-lg bg-ink-800/90 p-2 text-ink-300 ring-1 ring-white/5 transition-all hover:bg-ink-700 hover:text-ink-100 active:scale-95"
                  aria-label="Copy public key"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-medical-400" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
              {copied && (
                <p className="mt-1.5 flex items-center gap-1 text-[11px] text-medical-400">
                  <Check className="h-3 w-3" />
                  Copied to clipboard
                </p>
              )}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <button onClick={exportKey} className="btn-secondary">
                <Download className="h-4 w-4" />
                Export
              </button>
              <button
                onClick={generate}
                disabled={busy}
                className="btn-secondary"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                Regenerate
              </button>
            </div>
          </section>

          {/* Warning */}
          <section className="card border-emergency-900/50 bg-gradient-to-br from-emergency-950/30 to-emergency-950/10">
            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emergency-950/60 ring-1 ring-emergency-800/40">
                <AlertTriangle className="h-4 w-4 text-emergency-400" />
              </span>
              <div className="text-xs leading-relaxed">
                <p className="font-semibold text-emergency-300">
                  Keep your private key safe
                </p>
                <p className="mt-1 text-emergency-300/70">
                  It is stored only in this browser&apos;s IndexedDB. If you
                  clear browser data or switch devices, you&apos;ll lose the
                  ability to decrypt vaults registered with this key.{" "}
                  <button
                    onClick={exportKey}
                    className="font-semibold text-emergency-200 underline decoration-emergency-500/40 underline-offset-2 hover:decoration-emergency-400"
                  >
                    Export a backup
                  </button>
                  .
                </p>
              </div>
            </div>
          </section>

          {/* How it works */}
          <section className="card space-y-4">
            <div className="flex items-center gap-2 text-ink-300">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink-800/60">
                <Info className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-semibold">
                How patients use your key
              </h2>
            </div>
            <ol className="space-y-3">
              {[
                {
                  icon: Copy,
                  title: "Copy your public key",
                  desc: "Use the copy button above.",
                  href: null,
                },
                {
                  icon: Smartphone,
                  title: "Patient registers a vault",
                  desc: "They paste your key during registration.",
                  href: "/register",
                },
                {
                  icon: Lock,
                  title: "Record is encrypted",
                  desc: "Only your private key can decrypt it.",
                  href: null,
                },
                {
                  icon: KeyRound,
                  title: "Scan in an emergency",
                  desc: "Use the scanner to access records.",
                  href: "/scan",
                },
              ].map((step, i) => {
                const Icon = step.icon;
                const content = (
                  <>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink-800/60 text-[11px] font-bold text-medical-400 ring-1 ring-white/5">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-sm font-medium text-ink-200">
                        <Icon className="h-3.5 w-3.5 text-ink-500" />
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-500">
                        {step.desc}
                      </p>
                    </div>
                    {step.href && (
                      <ChevronRight className="h-4 w-4 shrink-0 text-ink-600" />
                    )}
                  </>
                );
                return step.href ? (
                  <li key={i}>
                    <Link
                      href={step.href}
                      className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-ink-800/40"
                    >
                      {content}
                    </Link>
                  </li>
                ) : (
                  <li key={i} className="flex items-center gap-3 p-2">
                    {content}
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Danger zone */}
          <section className="card border-emergency-950/60">
            <div className="mb-3 flex items-center gap-2">
              <Trash2 className="h-3.5 w-3.5 text-ink-500" />
              <h2 className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
                Danger zone
              </h2>
            </div>
            {!confirmDelete ? (
              <button
                onClick={() => setConfirmDelete(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-ink-800 bg-ink-900/40 px-4 py-2.5 text-sm font-medium text-emergency-400 transition-colors hover:border-emergency-900/60 hover:bg-emergency-950/30 hover:text-emergency-300"
              >
                <Trash2 className="h-4 w-4" />
                Delete responder key
              </button>
            ) : (
              <div className="animate-fade-in space-y-3 rounded-xl border border-emergency-900/50 bg-emergency-950/20 p-3">
                <p className="text-xs leading-relaxed text-emergency-300">
                  Deleting this key means you can no longer decrypt vaults
                  registered with it. Export a backup first.
                </p>
                <div className="flex gap-2">
                  <button onClick={remove} className="btn-primary flex-1">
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
          </section>
        </>
      )}

      {error && (
        <div className="animate-fade-in flex items-start gap-2 rounded-xl border border-emergency-800 bg-emergency-950/40 p-3 text-sm text-emergency-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}