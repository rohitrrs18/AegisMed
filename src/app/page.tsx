import Link from "next/link";
import {
  ShieldCheck,
  QrCode,
  WifiOff,
  Fingerprint,
  HeartPulse,
  ScanLine,
  ArrowRight,
  Lock,
  Zap,
  Activity,
  Cpu,
  Layers,
  Sparkles,
  CheckCircle2,
  Clock,
  Smartphone,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="animate-fade-in space-y-14 pt-4 pb-12">
      {/* ============================================================
          TOP STATUS BAR
      ============================================================ */}
      <div className="flex items-center justify-between gap-3 rounded-full border border-ink-800/60 bg-ink-900/40 px-4 py-2 text-xs backdrop-blur-md">
        <div className="flex items-center gap-2 text-medical-400">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-medical-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-medical-500" />
          </span>
          <span className="font-mono uppercase tracking-wider">
            System Online · Offline Ready
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-ink-400">
          <span className="hidden sm:inline">ECDH P-256</span>
          <span className="hidden sm:inline">AES-256-GCM</span>
          <span className="flex items-center gap-1 rounded-full bg-emergency-950/50 px-2 py-0.5 text-emergency-400 ring-1 ring-emergency-800/40">
            <Lock className="h-3 w-3" />
            <span className="hidden xs:inline">Zero-Knowledge</span>
          </span>
        </div>
      </div>

      {/* ============================================================
          HERO
      ============================================================ */}
      <section className="relative text-center">
        {/* Ambient glow */}
        <div className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center">
          <div className="h-72 w-72 rounded-full bg-emergency-600/15 blur-[110px]" />
          <div className="absolute h-40 w-40 rounded-full bg-medical-500/10 blur-[80px]" />
        </div>

        {/* Eyebrow */}
        <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-ink-800/60 bg-ink-900/40 px-3 py-1 text-[11px] font-medium text-ink-400 backdrop-blur-sm">
          <ShieldCheck className="h-3.5 w-3.5 text-medical-400" />
          Emergency-ready medical identity
        </div>

        <h1 className="text-balance text-4xl font-extrabold tracking-tight sm:text-6xl">
          Your medical record,
          <br />
          <span className="bg-gradient-to-r from-emergency-400 via-emergency-500 to-medical-400 bg-clip-text text-transparent">
            locked until it matters.
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-balance text-sm leading-relaxed text-ink-400 sm:text-base">
          In an emergency, first responders can&apos;t unlock your phone. This
          app puts an <strong className="text-ink-200">encrypted</strong> medical
          QR on your lock screen that only an{" "}
          <strong className="text-ink-200">authorized responder key</strong> can
          decrypt — with zero internet.
        </p>

        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/register"
            className="btn-primary w-full py-4 text-base shadow-lg shadow-emergency-950/50 sm:w-auto sm:px-8"
          >
            <HeartPulse className="h-5 w-5" />
            Create My Vault
          </Link>
          <Link
            href="/scan"
            className="btn-secondary w-full py-4 text-base sm:w-auto sm:px-8"
          >
            <ScanLine className="h-5 w-5" />
            Responder Portal
          </Link>
        </div>

        {/* Trust row */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-ink-500">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-3 w-3 text-medical-500" />
            No account required
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-3 w-3 text-medical-500" />
            Setup in 60 seconds
          </span>
          <span className="flex items-center gap-1.5">
            <Smartphone className="h-3 w-3 text-medical-500" />
            Works on any device
          </span>
        </div>
      </section>

      {/* ============================================================
          THE CONTRAST DEMO
      ============================================================ */}
      <section className="relative">
        <div className="mb-4 flex items-center justify-between text-[11px] font-mono uppercase tracking-widest text-ink-500">
          <span>Cryptographic Proof</span>
          <span className="flex items-center gap-1.5 rounded-full bg-ink-900/60 px-2 py-0.5">
            <Activity className="h-3 w-3 text-medical-400" />
            Live simulation
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {/* Unauthorized */}
          <div className="card group border-ink-800/80 bg-ink-950/50">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-ink-400">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-800/60 ring-1 ring-white/5">
                  <QrCode className="h-4 w-4" />
                </span>
                <span className="text-sm font-semibold">Unauthorized Scan</span>
              </div>
              <span className="badge bg-ink-800 text-ink-400">Blocked</span>
            </div>
            <pre className="mono overflow-x-auto rounded-xl border border-ink-800/50 bg-ink-950/80 p-4 text-xs text-ink-500 transition-colors group-hover:border-ink-700">
{`{
  "v": 1,
  "pub": "BK8f2…",
  "iv":  "9a3c…",
  "ct":  "a7f1e2d…"
}`}
            </pre>
            <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-500">
              <Lock className="h-3.5 w-3.5" />
              Ciphertext only. Mathematically useless.
            </p>
          </div>

          {/* Authorized */}
          <div className="card group relative overflow-hidden border-medical-800/60 bg-medical-950/10">
            {/* Top accent line */}
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-medical-500/60 to-transparent opacity-60 transition-opacity group-hover:opacity-100" />

            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-medical-300">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-medical-950/60 ring-1 ring-medical-800/40">
                  <ShieldCheck className="h-4 w-4 text-medical-400" />
                </span>
                <span className="text-sm font-semibold">Authorized Responder</span>
              </div>
              <span className="badge-medical">Decrypted</span>
            </div>
            <pre className="mono overflow-x-auto rounded-xl border border-medical-900/50 bg-medical-950/40 p-4 text-xs text-medical-200">
{`{
  "name": "Jane Doe",
  "bloodType": "O-",
  "allergies": ["penicillin"],
  "conditions": ["diabetes"]
}`}
            </pre>
            <p className="mt-4 flex items-center gap-1.5 text-xs text-medical-400">
              <Zap className="h-3.5 w-3.5" />
              Decrypted offline in &lt;100 ms.
            </p>
          </div>
        </div>
      </section>

      {/* ============================================================
          BENTO BOX FEATURES
      ============================================================ */}
      <section>
        <h2 className="mb-4 text-[11px] font-mono font-semibold uppercase tracking-widest text-ink-500">
          System Capabilities
        </h2>
        <div className="grid auto-rows-[140px] grid-cols-2 gap-3 sm:grid-cols-4">
          {/* Offline — wide */}
          <div className="card col-span-2 flex flex-col justify-between p-4 transition-colors hover:border-ink-600">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-800/60 text-medical-400 ring-1 ring-white/5">
              <WifiOff className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink-100">100% Offline</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-400">
                No server, no API, no network. Works in tunnels, disasters, dead
                zones.
              </p>
            </div>
          </div>

          {/* Zero Knowledge — tall */}
          <div className="card col-span-1 row-span-2 flex flex-col justify-between bg-gradient-to-b from-ink-900 to-ink-950 p-4 transition-colors hover:border-ink-600">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-800/60 text-emergency-400 ring-1 ring-white/5">
              <Fingerprint className="h-4 w-4" />
            </div>
            <div className="mt-4">
              <h3 className="text-sm font-bold text-ink-100">Zero-Knowledge</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-400">
                ECDH P-256 + HKDF + AES-256-GCM. The QR alone reveals nothing.
              </p>
            </div>
          </div>

          {/* Two-party */}
          <div className="card col-span-1 flex flex-col justify-between p-4 transition-colors hover:border-ink-600">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-800/60 text-medical-400 ring-1 ring-white/5">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink-100">Two-Party Unlock</h3>
              <p className="mt-1 text-[10px] leading-relaxed text-ink-400">
                Requires both keys
              </p>
            </div>
          </div>

          {/* Lock Screen */}
          <div className="card col-span-2 flex flex-col justify-between p-4 transition-colors hover:border-ink-600 sm:col-span-1">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-800/60 text-ink-300 ring-1 ring-white/5">
              <QrCode className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink-100">Lock-Screen QR</h3>
              <p className="mt-1 text-[10px] text-ink-400">NFC &amp; PWA ready</p>
            </div>
          </div>

          {/* WebCrypto */}
          <div className="card col-span-2 flex flex-col justify-between p-4 transition-colors hover:border-ink-600 sm:col-span-1">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-800/60 text-emergency-400 ring-1 ring-white/5">
              <Cpu className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink-100">WebCrypto API</h3>
              <p className="mt-1 text-[10px] text-ink-400">
                Hardware-level security
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          CTA STRIP
      ============================================================ */}
      <section className="card-hero relative overflow-hidden text-center">
        {/* Decorative background grid */}
        <div className="absolute inset-0 bg-grid-pattern bg-grid opacity-20" />
        {/* Radial glow */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(239,68,68,0.12),transparent_60%)]" />

        <div className="relative z-10">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emergency-600/20 ring-1 ring-emergency-500/40">
            <Sparkles className="h-6 w-6 text-emergency-400" />
          </div>
          <h3 className="text-xl font-bold tracking-tight text-ink-50">
            Experience the full loop
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-400">
            Generate a responder key, create an encrypted vault, and scan it —
            all in under 60 seconds.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/responder"
              className="btn-teal w-full sm:w-auto sm:px-6"
            >
              Step 1 · Get Responder Key
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/register"
              className="btn-primary w-full sm:w-auto sm:px-6"
            >
              Step 2 · Create Vault
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}