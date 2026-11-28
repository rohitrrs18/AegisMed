"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import {
  ScanLine,
  Camera,
  CameraOff,
  Loader2,
  AlertCircle,
  ShieldCheck,
  Droplet,
  AlertTriangle,
  HeartPulse,
  Pill,
  Phone,
  FileText,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  ClipboardPaste,
} from "lucide-react";
import jsQR from "jsqr";
import { loadResponder } from "@/lib/db";
import { deriveAesKeyForScan, decryptRecord } from "@/lib/crypto";
import { parsePayload } from "@/lib/qr";
import type { MedicalRecord, QRPayload } from "@/types";

type ScanState = "idle" | "starting" | "scanning" | "decrypting" | "result" | "error";

export default function ScanPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [state, setState] = useState<ScanState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [record, setRecord] = useState<MedicalRecord | null>(null);
  const [hasResponderKey, setHasResponderKey] = useState<boolean | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualText, setManualText] = useState("");

  useEffect(() => {
    loadResponder().then((r) => setHasResponderKey(!!r));
  }, []);

  const stopCamera = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const handlePayload = useCallback(
    async (raw: string) => {
      stopCamera();
      setState("decrypting");
      setError(null);
      try {
        const payload: QRPayload = parsePayload(raw);
        const responder = await loadResponder();
        if (!responder) {
          throw new Error(
            "No responder key on this device. Go to /responder first."
          );
        }
        
        // Use the explicit explicit function to avoid instanceof bugs
        const aesKey = await deriveAesKeyForScan(responder.privateKey, payload.pub);
        
        const plaintext = await decryptRecord(payload, aesKey);
        setRecord(plaintext);
        setState("result");
      } catch (e) {
        console.error(e);
        setError(
          e instanceof Error
            ? e.message
            : "Could not decrypt. Wrong key or corrupted payload."
        );
        setState("error");
      }
    },
    [stopCamera]
  );

  const startScan = useCallback(async () => {
    setError(null);
    setState("starting");

    if (!hasResponderKey) {
      setError("Load a responder key first (see /responder).");
      setState("error");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas) throw new Error("Camera elements not ready.");

      video.srcObject = stream;
      await video.play();
      setState("scanning");

      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("Canvas 2D context unavailable.");

      const tick = () => {
        if (!videoRef.current || !streamRef.current) return;
        const v = videoRef.current;
        if (v.readyState === v.HAVE_ENOUGH_DATA) {
          canvas.width = v.videoWidth;
          canvas.height = v.videoHeight;
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "dontInvert",
          });
          if (code?.data) {
            handlePayload(code.data);
            return;
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch (e) {
      console.error(e);
      stopCamera();
      setError(
        e instanceof Error
          ? e.message
          : "Camera access denied. Use manual paste instead."
      );
      setState("error");
    }
  }, [hasResponderKey, handlePayload, stopCamera]);

  const reset = () => {
    stopCamera();
    setState("idle");
    setRecord(null);
    setError(null);
    setManualText("");
    setManualOpen(false);
  };

  return (
    <div className="animate-fade-in space-y-5 pt-2">
      <div>
        <Link
          href="/"
          className="mb-3 inline-flex items-center gap-1 text-sm text-ink-400 hover:text-ink-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
        <h1 className="text-2xl font-bold">Responder Scan</h1>
        <p className="mt-1 text-sm text-ink-400">
          Scan a patient&apos;s emergency QR to decrypt their medical record.
          Requires your responder private key.
        </p>
      </div>

      {hasResponderKey === false && (
        <div className="card border-emergency-800 bg-emergency-950/30 text-sm text-emergency-200">
          <KeyRound className="mb-1 inline h-4 w-4" /> No responder key loaded.
          <Link href="/responder" className="ml-1 underline">
            Generate one →
          </Link>
        </div>
      )}

      {state === "idle" && (
        <section className="card space-y-3">
          <div className="rounded-2xl border border-dashed border-ink-700 bg-ink-900/40 p-10 text-center">
            <Camera className="mx-auto mb-2 h-10 w-10 text-ink-500" />
            <p className="text-sm text-ink-400">Camera preview will appear here.</p>
          </div>
          <button onClick={startScan} className="btn-primary w-full py-4">
            <ScanLine className="h-5 w-5" />
            Start Camera Scan
          </button>
          <button
            onClick={() => setManualOpen((o) => !o)}
            className="btn-ghost w-full"
          >
            <ClipboardPaste className="h-4 w-4" />
            Or paste payload manually
          </button>
          {manualOpen && (
            <ManualPaste
              text={manualText}
              setText={setManualText}
              onSubmit={() => handlePayload(manualText)}
            />
          )}
        </section>
      )}

      {(state === "starting" || state === "scanning") && (
        <section className="card overflow-hidden p-0">
          <div className="relative aspect-square w-full bg-black">
            <video
              ref={videoRef}
              playsInline
              muted
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="relative h-56 w-56 rounded-2xl border-2 border-medical-400/80 shadow-[0_0_40px_-4px_rgba(20,184,166,0.6)]">
                <span className="absolute -left-px -top-px h-6 w-6 rounded-tl-2xl border-l-4 border-t-4 border-medical-400" />
                <span className="absolute -right-px -top-px h-6 w-6 rounded-tr-2xl border-r-4 border-t-4 border-medical-400" />
                <span className="absolute -bottom-px -left-px h-6 w-6 rounded-bl-2xl border-b-4 border-l-4 border-medical-400" />
                <span className="absolute -bottom-px -right-px h-6 w-6 rounded-br-2xl border-b-4 border-r-4 border-medical-400" />
              </div>
            </div>
            {state === "starting" && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                <Loader2 className="h-8 w-8 animate-spin text-medical-400" />
              </div>
            )}
          </div>
          <div className="flex items-center justify-between p-3">
            <p className="text-xs text-ink-400">
              Align the QR within the frame…
            </p>
            <button onClick={reset} className="btn-ghost px-2 py-1 text-xs">
              <CameraOff className="h-4 w-4" />
              Stop
            </button>
          </div>
          <canvas ref={canvasRef} className="hidden" />
        </section>
      )}

      {state === "decrypting" && (
        <div className="flex min-h-[40vh] flex-col items-center justify-center text-center">
          <Loader2 className="h-8 w-8 animate-spin text-medical-400" />
          <p className="mt-3 text-sm text-ink-400">
            Deriving shared secret &amp; decrypting…
          </p>
        </div>
      )}

      {state === "error" && (
        <section className="card border-emergency-800 bg-emergency-950/30">
          <div className="flex items-start gap-2 text-emergency-200">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="text-sm font-semibold">Decryption failed</p>
              <p className="mt-1 text-sm text-emergency-300/90">{error}</p>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button onClick={startScan} className="btn-primary flex-1">
              Try again
            </button>
            <button onClick={reset} className="btn-secondary flex-1">
              Cancel
            </button>
          </div>
          <button
            onClick={() => setManualOpen((o) => !o)}
            className="btn-ghost mt-2 w-full text-xs"
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            Paste payload manually
          </button>
          {manualOpen && (
            <ManualPaste
              text={manualText}
              setText={setManualText}
              onSubmit={() => handlePayload(manualText)}
            />
          )}
        </section>
      )}

      {state === "result" && record && (
        <section className="space-y-3">
          <div className="card border-medical-700/60 bg-medical-950/20">
            <div className="flex items-center gap-2 text-medical-300">
              <CheckCircle2 className="h-5 w-5" />
              <span className="text-sm font-semibold">Decrypted successfully</span>
            </div>
            <p className="mt-1 text-xs text-medical-400/80">
              Verified via ECDH P-256 + AES-256-GCM · Offline
            </p>
          </div>

          <div className="card-hero">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-widest text-ink-500">
                  Patient
                </p>
                <h2 className="text-xl font-bold">{record.name}</h2>
                {record.dob && (
                  <p className="text-xs text-ink-400">DOB {record.dob}</p>
                )}
              </div>
              {record.bloodType && (
                <div className="text-center">
                  <div className="rounded-xl bg-emergency-600/20 px-3 py-2 text-emergency-300 ring-1 ring-emergency-600/40">
                    <Droplet className="mx-auto mb-0.5 h-4 w-4" />
                    <span className="text-lg font-bold">{record.bloodType}</span>
                  </div>
                  <p className="mt-1 text-[10px] uppercase tracking-wider text-ink-500">
                    Blood
                  </p>
                </div>
              )}
            </div>
          </div>

          {record.allergies.length > 0 && (
            <ResultBlock
              icon={<AlertTriangle className="h-4 w-4" />}
              title="Allergies"
              accent="emergency"
            >
              <div className="flex flex-wrap gap-1.5">
                {record.allergies.map((a) => (
                  <span key={a} className="badge-emergency">
                    {a}
                  </span>
                ))}
              </div>
            </ResultBlock>
          )}

          {record.conditions.length > 0 && (
            <ResultBlock
              icon={<HeartPulse className="h-4 w-4" />}
              title="Conditions"
              accent="medical"
            >
              <div className="flex flex-wrap gap-1.5">
                {record.conditions.map((c) => (
                  <span key={c} className="badge-medical">
                    {c}
                  </span>
                ))}
              </div>
            </ResultBlock>
          )}

          {record.medications && (
            <ResultBlock icon={<Pill className="h-4 w-4" />} title="Medications">
              <p className="text-sm text-ink-200">{record.medications}</p>
            </ResultBlock>
          )}

          {record.emergencyContact && (
            <ResultBlock icon={<Phone className="h-4 w-4" />} title="Emergency contact">
              <a
                href={`tel:${record.emergencyContact}`}
                className="text-sm font-medium text-medical-400 underline"
              >
                {record.emergencyContact}
              </a>
            </ResultBlock>
          )}

          {record.notes && (
            <ResultBlock icon={<FileText className="h-4 w-4" />} title="Notes">
              <p className="whitespace-pre-wrap text-sm text-ink-200">
                {record.notes}
              </p>
            </ResultBlock>
          )}

          <button onClick={reset} className="btn-secondary w-full">
            <ScanLine className="h-4 w-4" />
            Scan another
          </button>
        </section>
      )}
    </div>
  );
}

function ManualPaste({
  text,
  setText,
  onSubmit,
}: {
  text: string;
  setText: (v: string) => void;
  onSubmit: () => void;
}) {
  return (
    <div className="space-y-2">
      <textarea
        className="input mono min-h-[100px] resize-none text-xs"
        placeholder='Paste the QR payload JSON here…'
        value={text}
        onChange={(e) => setText(e.target.value)}
        spellCheck={false}
      />
      <button
        onClick={onSubmit}
        disabled={!text.trim()}
        className="btn-teal w-full"
      >
        <ShieldCheck className="h-4 w-4" />
        Decrypt payload
      </button>
    </div>
  );
}

function ResultBlock({
  icon,
  title,
  accent,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  accent?: "emergency" | "medical";
  children: React.ReactNode;
}) {
  const accentClass =
    accent === "emergency"
      ? "text-emergency-400"
      : accent === "medical"
      ? "text-medical-400"
      : "text-ink-400";
  return (
    <div className="card">
      <div className={`mb-2 flex items-center gap-2 ${accentClass}`}>
        {icon}
        <h3 className="text-xs font-semibold uppercase tracking-wider">{title}</h3>
      </div>
      {children}
    </div>
  );
}