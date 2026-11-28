"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  User,
  Droplet,
  Pill,
  HeartPulse,
  AlertTriangle,
  FileText,
  KeyRound,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  ArrowLeft,
  Plus,
  X,
} from "lucide-react";
import { createPatientVault, encryptRecord } from "@/lib/crypto";
import { saveVault, VaultRecord } from "@/lib/db";
import { buildPayload } from "@/lib/qr";
import type { MedicalRecord } from "@/types";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

const COMMON_ALLERGIES = [
  "Penicillin",
  "Sulfa drugs",
  "Aspirin",
  "Latex",
  "Peanuts",
  "Shellfish",
  "Iodine",
];

const COMMON_CONDITIONS = [
  "Diabetes",
  "Epilepsy",
  "Asthma",
  "Heart disease",
  "Hypertension",
  "Anticoagulants",
  "Pacemaker",
];

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [bloodType, setBloodType] = useState<string>("");
  const [allergies, setAllergies] = useState<string[]>([]);
  const [conditions, setConditions] = useState<string[]>([]);
  const [medications, setMedications] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [notes, setNotes] = useState("");
  const [responderPubKey, setResponderPubKey] = useState("");

  const [customAllergy, setCustomAllergy] = useState("");
  const [customCondition, setCustomCondition] = useState("");

  const [status, setStatus] = useState<"idle" | "saving" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  const toggle = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const addCustom = (
    value: string,
    setValue: (v: string) => void,
    list: string[],
    setList: (v: string[]) => void
  ) => {
    const v = value.trim();
    if (!v || list.includes(v)) return;
    setList([...list, v]);
    setValue("");
  };

  const validate = (): string | null => {
    if (!name.trim()) return "Please enter your full name.";
    if (!bloodType) return "Please select your blood type.";
    if (!responderPubKey.trim())
      return "Please paste a responder public key (go to /responder to generate one).";
    try {
      atob(responderPubKey.trim());
    } catch {
      return "Responder public key is not valid base64.";
    }
    return null;
  };

  const handleSave = async () => {
    setError(null);
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setStatus("saving");
    try {
      const record: MedicalRecord = {
        name: name.trim(),
        dob: dob || undefined,
        bloodType,
        allergies,
        conditions,
        medications: medications.trim() || undefined,
        emergencyContact: emergencyContact.trim() || undefined,
        notes: notes.trim() || undefined,
      };

      // 1. Generate patient keypair + derive AES key
      const { patientPrivateKey, patientPublicKeyBase64, aesKey } =
        await createPatientVault(responderPubKey.trim());

      // 2. Encrypt the medical record
      const { ivBase64, ciphertextBase64 } = await encryptRecord(record, aesKey);

      // 3. Build QR payload
      const payload = buildPayload({
        version: 1,
        patientPublicKey: patientPublicKeyBase64,
        iv: ivBase64,
        ciphertext: ciphertextBase64,
      });

      // 4. Persist locally
      const vault: VaultRecord = {
        id: "primary",
        createdAt: Date.now(),
        patientPublicKey: patientPublicKeyBase64,
        patientPrivateKey,
        responderPublicKey: responderPubKey.trim(),
        payload,
      };
      await saveVault(vault);

      setStatus("done");
      setTimeout(() => router.push("/vault"), 900);
    } catch (e) {
      console.error(e);
      setError(
        e instanceof Error ? e.message : "Something went wrong while encrypting."
      );
      setStatus("idle");
    }
  };

  if (status === "done") {
    return (
      <div className="animate-fade-in flex min-h-[60vh] flex-col items-center justify-center text-center">
        <div className="mb-4 rounded-full bg-medical-600/20 p-4 text-medical-400">
          <CheckCircle2 className="h-10 w-10" />
        </div>
        <h1 className="text-2xl font-bold">Vault encrypted &amp; saved</h1>
        <p className="mt-2 max-w-sm text-sm text-ink-400">
          Redirecting to your lock-screen QR…
        </p>
        <Loader2 className="mt-4 h-5 w-5 animate-spin text-medical-400" />
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6 pt-2">
      <div>
        <Link
          href="/"
          className="mb-3 inline-flex items-center gap-1 text-sm text-ink-400 hover:text-ink-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
        <h1 className="text-2xl font-bold">Create your medical vault</h1>
        <p className="mt-1 text-sm text-ink-400">
          Everything below is encrypted <strong>on this device</strong>. Nothing
          is uploaded anywhere.
        </p>
      </div>

      <section className="card border-medical-900/50">
        <div className="mb-2 flex items-center gap-2 text-medical-300">
          <KeyRound className="h-5 w-5" />
          <h2 className="text-sm font-semibold">Authorized responder key</h2>
        </div>
        <p className="mb-3 text-xs text-ink-400">
          Paste the public key of your trusted hospital / EMS. Only devices
          holding the matching <em>private</em> key can decrypt your vault.{" "}
          <Link href="/responder" className="text-medical-400 underline">
            Generate one
          </Link>
          .
        </p>
        <textarea
          className="input mono min-h-[72px] resize-none"
          placeholder="BASE64_ECDH_PUBLIC_KEY"
          value={responderPubKey}
          onChange={(e) => setResponderPubKey(e.target.value)}
          spellCheck={false}
        />
      </section>

      <section className="card space-y-4">
        <SectionTitle icon={<User className="h-5 w-5" />} title="Identity" />

        <div>
          <label className="label" htmlFor="name">
            Full name *
          </label>
          <input
            id="name"
            className="input"
            placeholder="Jane Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="dob">
              Date of birth
            </label>
            <input
              id="dob"
              type="date"
              className="input"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Emergency contact</label>
            <input
              className="input"
              placeholder="+1 555 0123"
              value={emergencyContact}
              onChange={(e) => setEmergencyContact(e.target.value)}
              inputMode="tel"
            />
          </div>
        </div>
      </section>

      <section className="card space-y-3">
        <SectionTitle icon={<Droplet className="h-5 w-5" />} title="Blood type *" />
        <div className="grid grid-cols-4 gap-2">
          {BLOOD_TYPES.map((bt) => (
            <button
              key={bt}
              type="button"
              onClick={() => setBloodType(bt)}
              className={`rounded-xl border px-2 py-3 text-sm font-semibold transition-all ${
                bloodType === bt
                  ? "border-emergency-500 bg-emergency-600/20 text-emergency-300"
                  : "border-ink-700 bg-ink-900/60 text-ink-300 hover:border-ink-600"
              }`}
            >
              {bt}
            </button>
          ))}
        </div>
      </section>

      <section className="card space-y-3">
        <SectionTitle
          icon={<AlertTriangle className="h-5 w-5" />}
          title="Allergies"
        />
        <div className="flex flex-wrap gap-2">
          {[...COMMON_ALLERGIES, ...allergies.filter((a) => !COMMON_ALLERGIES.includes(a))].map(
            (a) => (
              <Chip
                key={a}
                label={a}
                active={allergies.includes(a)}
                onClick={() => toggle(allergies, setAllergies, a)}
              />
            )
          )}
          {allergies
            .filter((a) => !COMMON_ALLERGIES.includes(a))
            .map((a) => (
              <Chip
                key={a}
                label={a}
                active
                onRemove={() => setAllergies(allergies.filter((x) => x !== a))}
              />
            ))}
        </div>
        <div className="flex gap-2">
          <input
            className="input flex-1"
            placeholder="Add custom allergy"
            value={customAllergy}
            onChange={(e) => setCustomAllergy(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustom(customAllergy, setCustomAllergy, allergies, setAllergies);
              }
            }}
          />
          <button
            type="button"
            className="btn-secondary px-3"
            onClick={() =>
              addCustom(customAllergy, setCustomAllergy, allergies, setAllergies)
            }
            aria-label="Add allergy"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </section>

      <section className="card space-y-3">
        <SectionTitle
          icon={<HeartPulse className="h-5 w-5" />}
          title="Chronic conditions"
        />
        <div className="flex flex-wrap gap-2">
          {[
            ...COMMON_CONDITIONS,
            ...conditions.filter((c) => !COMMON_CONDITIONS.includes(c)),
          ].map((c) => (
            <Chip
              key={c}
              label={c}
              active={conditions.includes(c)}
              onClick={() => toggle(conditions, setConditions, c)}
            />
          ))}
          {conditions
            .filter((c) => !COMMON_CONDITIONS.includes(c))
            .map((c) => (
              <Chip
                key={c}
                label={c}
                active
                onRemove={() => setConditions(conditions.filter((x) => x !== c))}
              />
            ))}
        </div>
        <div className="flex gap-2">
          <input
            className="input flex-1"
            placeholder="Add custom condition"
            value={customCondition}
            onChange={(e) => setCustomCondition(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustom(customCondition, setCustomCondition, conditions, setConditions);
              }
            }}
          />
          <button
            type="button"
            className="btn-secondary px-3"
            onClick={() =>
              addCustom(customCondition, setCustomCondition, conditions, setConditions)
            }
            aria-label="Add condition"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </section>

      <section className="card space-y-4">
        <SectionTitle icon={<Pill className="h-5 w-5" />} title="Medications & notes" />
        <div>
          <label className="label" htmlFor="meds">
            Current medications
          </label>
          <input
            id="meds"
            className="input"
            placeholder="e.g. Warfarin 5mg daily"
            value={medications}
            onChange={(e) => setMedications(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="notes">
            Additional notes
          </label>
          <textarea
            id="notes"
            className="input min-h-[80px] resize-none"
            placeholder="Anything a first responder should know…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-emergency-800 bg-emergency-950/40 p-3 text-sm text-emergency-300">
          {error}
        </div>
      )}

      <div className="sticky bottom-4 z-10">
        <button
          type="button"
          onClick={handleSave}
          disabled={status === "saving"}
          className="btn-primary w-full py-4 text-base"
        >
          {status === "saving" ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Encrypting on this device…
            </>
          ) : (
            <>
              <ShieldCheck className="h-5 w-5" />
              Encrypt &amp; Save Vault
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function SectionTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2 text-ink-300">
      {icon}
      <h2 className="text-sm font-semibold">{title}</h2>
    </div>
  );
}

function Chip({
  label,
  active,
  onClick,
  onRemove,
}: {
  label: string;
  active?: boolean;
  onClick?: () => void;
  onRemove?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
        active
          ? "border-emergency-600 bg-emergency-600/20 text-emergency-300"
          : "border-ink-700 bg-ink-900/60 text-ink-300 hover:border-ink-600"
      }`}
    >
      {label}
      {onRemove && (
        <span
          role="button"
          tabIndex={0}
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              onRemove();
            }
          }}
          className="ml-0.5 rounded-full p-0.5 hover:bg-ink-800"
          aria-label={`Remove ${label}`}
        >
          <X className="h-3 w-3" />
        </span>
      )}
    </button>
  );
}