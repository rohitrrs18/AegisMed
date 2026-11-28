"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import { renderQrToCanvas } from "@/lib/qr";
import type { QRPayload } from "@/types";

export interface QRDisplayProps {
  payload: QRPayload;
  size?: number;
  className?: string;
}

/**
 * Renders a QR payload to a <canvas>.
 * White background + high error correction so it scans reliably from a screen.
 */
export function QRDisplay({ payload, size = 240, className }: QRDisplayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [state, setState] = useState<"idle" | "rendering" | "ready" | "error">(
    "idle"
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    setState("rendering");
    setError(null);

    renderQrToCanvas(canvas, payload, size)
      .then(() => {
        if (!cancelled) setState("ready");
      })
      .catch((e) => {
        if (cancelled) return;
        console.error("[QRDisplay] render failed", e);
        setError(e instanceof Error ? e.message : "Failed to render QR.");
        setState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [payload, size]);

  return (
    <div
      className={`relative inline-flex items-center justify-center ${className ?? ""}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label="Emergency medical QR code"
    >
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        className={`qr-crisp h-full w-full rounded-lg ${
          state === "ready" ? "opacity-100" : "opacity-0"
        } transition-opacity duration-200`}
      />

      {state === "rendering" && (
        <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-white">
          <Loader2 className="h-6 w-6 animate-spin text-ink-400" />
        </div>
      )}

      {state === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-lg border border-emergency-300 bg-white p-3 text-center">
          <AlertCircle className="h-5 w-5 text-emergency-600" />
          <p className="text-[10px] font-medium text-emergency-700">
            {error ?? "Could not render QR"}
          </p>
        </div>
      )}
    </div>
  );
}