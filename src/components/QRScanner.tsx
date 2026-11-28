"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import jsQR from "jsqr";
import { CameraOff, Loader2, ScanLine } from "lucide-react";

export interface QRScannerProps {
  /** Called when a QR code is successfully decoded. */
  onScan: (data: string) => void;
  /** Called on camera error (permission denied, no camera, etc.). */
  onError?: (error: Error) => void;
  /** Called when the scanner starts/stops (useful for parent UI). */
  onStateChange?: (state: ScannerState) => void;
  /** Stop after the first successful scan. Default true. */
  stopOnFirstScan?: boolean;
  /** Preferred camera. Defaults to the environment (rear) camera. */
  facingMode?: "user" | "environment";
  className?: string;
}

export type ScannerState = "idle" | "starting" | "scanning" | "error";

/**
 * A self-contained camera QR scanner.
 *
 * - Uses getUserMedia + jsQR
 * - Renders a hidden canvas for decoding
 * - Cleans up the media stream on unmount
 * - Shows a scanning frame overlay for UX
 */
export function QRScanner({
  onScan,
  onError,
  onStateChange,
  stopOnFirstScan = true,
  facingMode = "environment",
  className,
}: QRScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const stoppedRef = useRef(false);

  const [state, setState] = useState<ScannerState>("idle");
  const [error, setError] = useState<string | null>(null);

  const emitState = useCallback(
    (s: ScannerState) => {
      setState(s);
      onStateChange?.(s);
    },
    [onStateChange]
  );

  const stop = useCallback(() => {
    stoppedRef.current = true;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    emitState("idle");
  }, [emitState]);

  const start = useCallback(async () => {
    stoppedRef.current = false;
    setError(null);
    emitState("starting");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      if (stoppedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas) throw new Error("Scanner elements not ready.");

      video.srcObject = stream;
      await video.play();

      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("Canvas 2D context unavailable.");

      emitState("scanning");

      const tick = () => {
        if (stoppedRef.current || !videoRef.current) return;
        const v = videoRef.current;
        if (v.readyState === v.HAVE_ENOUGH_DATA) {
          canvas.width = v.videoWidth;
          canvas.height = v.videoHeight;
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(img.data, img.width, img.height, {
            inversionAttempts: "attemptBoth",
          });
          if (code?.data) {
            if (stopOnFirstScan) {
              stop();
            }
            onScan(code.data);
            if (stopOnFirstScan) return;
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch (e) {
      const err = e instanceof Error ? e : new Error("Camera access failed.");
      setError(err.message);
      emitState("error");
      onError?.(err);
      stop();
    }
  }, [facingMode, stopOnFirstScan, onScan, onError, emitState, stop]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  // ----- render -----

  return (
    <div className={className}>
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-black">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`h-full w-full object-cover transition-opacity ${
            state === "scanning" ? "opacity-100" : "opacity-40"
          }`}
        />

        {/* Idle overlay */}
        {state === "idle" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center">
            <ScanLine className="h-10 w-10 text-ink-400" />
            <button
              type="button"
              onClick={start}
              className="btn-primary px-5 py-2.5 text-sm"
            >
              Start Camera
            </button>
          </div>
        )}

        {/* Starting overlay */}
        {state === "starting" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60">
            <Loader2 className="h-7 w-7 animate-spin text-medical-400" />
            <p className="text-xs text-ink-300">Starting camera…</p>
          </div>
        )}

        {/* Scanning frame overlay */}
        {state === "scanning" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative h-56 w-56 rounded-2xl border-2 border-medical-400/80 shadow-[0_0_40px_-4px_rgba(20,184,166,0.6)]">
              <span className="absolute -left-px -top-px h-6 w-6 rounded-tl-2xl border-l-4 border-t-4 border-medical-400" />
              <span className="absolute -right-px -top-px h-6 w-6 rounded-tr-2xl border-r-4 border-t-4 border-medical-400" />
              <span className="absolute -bottom-px -left-px h-6 w-6 rounded-bl-2xl border-b-4 border-l-4 border-medical-400" />
              <span className="absolute -bottom-px -right-px h-6 w-6 rounded-br-2xl border-b-4 border-r-4 border-medical-400" />
            </div>
          </div>
        )}

        {/* Error overlay */}
        {state === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70 p-4 text-center">
            <CameraOff className="h-8 w-8 text-emergency-400" />
            <p className="text-xs text-emergency-300">
              {error ?? "Camera unavailable."}
            </p>
            <button
              type="button"
              onClick={start}
              className="btn-secondary mt-1 px-4 py-2 text-xs"
            >
              Try again
            </button>
          </div>
        )}

        <canvas ref={canvasRef} className="hidden" />
      </div>

      {state === "scanning" && (
        <div className="mt-2 flex items-center justify-between">
          <p className="text-xs text-ink-400">Align QR within the frame…</p>
          <button
            type="button"
            onClick={stop}
            className="btn-ghost px-2 py-1 text-xs"
          >
            <CameraOff className="h-3.5 w-3.5" />
            Stop
          </button>
        </div>
      )}
    </div>
  );
}