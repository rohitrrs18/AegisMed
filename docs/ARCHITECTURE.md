Architecture — Emergency Medical Vault
Architecture overview for hackathon judges, reviewers, and contributors. This document describes the intended design; implementation details should be verified against the source code.

1. System Overview
Emergency Medical Vault (EMV) is designed as a client-side Progressive Web App (PWA). Medical-record encryption, decryption, and local storage are intended to run in the browser. The prototype does not require an application backend or server-side medical-record database.
┌────────────────────────────── Browser / PWA ──────────────────────────────┐
│                                                                            │
│  Next.js App Router ── React UI ── Web Crypto API ── IndexedDB             │
│         │                │               │                                 │
│         │                ├── QR display / scanner                         │
│         │                └── Camera / WebNFC support                       │
│         │                                                                  │
│         └──────────── Service worker / cached app shell                    │
│                                                                            │
└────────────────────────────────────────────────────────────────────────────┘
The intended design keeps medical records and cryptographic operations on the client. Offline behavior depends on the service worker, cached assets, and browser support being configured correctly.
2. Module Boundaries
Layer	Files	Responsibility
Types	src/types/index.ts	Shared data and payload types
Cryptography	src/lib/crypto.ts	ECDH, HKDF, AES-GCM operations
Storage	src/lib/db.ts	IndexedDB persistence
QR	src/lib/qr.ts	QR payload creation, parsing, and rendering helpers
NFC	src/lib/nfc.ts	WebNFC read/write helpers
UI primitives	src/components/ui/*	Reusable Button, Card, and Input components
UI components	src/components/*	Navbar, QR display/scanner, and service-worker registration
Pages	src/app/*/page.tsx	Screen-level application flow


The intended dependency direction is from pages to components and libraries. Libraries should not import UI components, and pages should not import other pages. Keeping these boundaries helps make modules easier to test and replace.
3. Cryptographic Protocol
3.1 Key Roles
The design uses a responder key pair and a fresh patient key pair for each vault.
Responder key pair
  pub_R  — responder public key
  priv_R — responder private key

Patient key pair, generated per vault
  pub_P  — patient public key, included in the QR payload
  priv_P — patient private key, used during registration

ECDH shared secret
       ↓
HKDF-SHA-256
       ↓
AES-256-GCM key
       ↓
Encrypted medical record
The patient private key is needed to derive the encryption key during registration. The responder decrypts using the responder private key and the patient public key. Confirm whether retaining priv_P in IndexedDB is necessary for the implemented workflow.
3.2 Registration — Patient Side
The intended registration flow is:
1. Generate a fresh ECDH P-256 patient key pair.
2. Import the responder’s public key.
3. Derive a shared secret using the patient private key and responder public key.
4. Derive an AES-256 key using HKDF-SHA-256.
5. Encrypt the medical record with AES-GCM and a fresh 12-byte IV.
6. Build the QR payload containing the version, patient public key, IV, and ciphertext.
7. Store the encrypted payload and any required local key material in IndexedDB.
The derived AES key and plaintext record should not be persisted.
3.3 Scanning — Responder Side
The intended responder flow is:
1. Parse and validate the QR payload.
2. Load the responder private key from local storage.
3. Derive the shared secret using the responder private key and patient public key.
4. Derive the AES key using the same HKDF parameters.
5. Decrypt and authenticate the ciphertext using AES-GCM.
6. Display the record only after successful authentication.
If AES-GCM authentication fails, the app should reject the payload and display a generic decryption error.
3.4 QR Payload
The payload is intended to contain only the information required for decryption:
{
  "v": 1,
  "pub": "<patient public key>",
  "iv": "<initialization vector>",
  "ct": "<ciphertext and authentication tag>"
}
The QR should not contain the plaintext record or either private key. Anyone who obtains the QR can still copy or share its ciphertext and metadata.
4. End-to-End Data Flow
4.1 Registration
/register form
      ↓
React state
      ↓
Generate patient key pair
      ↓
ECDH + HKDF
      ↓
Encrypt medical record with AES-GCM
      ↓
Build QR payload
      ↓
Save required local data in IndexedDB
      ↓
Navigate to /vault
4.2 Scanning
/scan camera
      ↓
QR decoder
      ↓
Parse and validate payload
      ↓
Load responder private key
      ↓
ECDH + HKDF
      ↓
AES-GCM authenticated decryption
      ↓
Display record after successful decryption
5. Storage Model
The intended IndexedDB database is emv, with separate stores for the patient vault and responder key.
emv
├── vault
│   └── primary
│       ├── createdAt
│       ├── patientPublicKey
│       ├── patientPrivateKey   (if required by the implementation)
│       ├── responderPublicKey
│       └── payload
└── responder
    └── primary
        ├── createdAt
        ├── publicKeyBase64
        └── privateKey
The exact schema, key extractability, and IndexedDB records must match src/lib/db.ts and src/lib/crypto.ts.
Data Intended Not to Be Persisted
- Plaintext medical records
- Derived AES-GCM keys
- Unnecessary logs, telemetry, or analytics data
CryptoKey objects can be stored through browser structured cloning. Whether a private key is extractable depends on how it was generated or imported. Storing a CryptoKey in IndexedDB does not, by itself, guarantee protection against malicious same-origin script or a compromised device.
6. Offline Strategy
The service worker in public/sw.js is intended to cache the app shell and required assets.
Resource	Intended Strategy
App navigation	Network-first with cached fallback, if supported by the app configuration
Static assets	Cache-first
API routes	No application API routes are intended
Development-only resources	Excluded from production caching


Offline use requires the app to have been loaded and the necessary assets cached beforehand. Camera, NFC, and other browser features may have additional device, browser, or permission requirements.
PWA Behavior
- public/manifest.json provides the app’s install metadata.
- Supported browsers may offer an “Add to Home Screen” flow.
- QR scanning is the intended cross-device sharing method.
- WebNFC support is browser- and device-dependent; it should not be treated as universally available.
7. Intended Security Properties
Property	Design Mechanism	Important Caveat
Medical-record confidentiality	ECDH-derived key and AES-GCM	Depends on correct key handling and responder-key secrecy
Tamper detection	AES-GCM authentication tag	Metadata must also be authenticated where relevant
Per-vault key separation	Fresh patient key pair per vault	Does not provide forward secrecy against compromise of a static responder key
Responder access	Responder private key required for decryption	A public key alone does not prove responder identity
QR confidentiality	QR contains public metadata and ciphertext	QR payloads can still be copied or replayed
Offline operation	Cached app assets and local storage	Must be verified on the target browsers and devices
No hardcoded secrets	Keys generated or supplied at runtime	Must be confirmed by reviewing the code and build output


8. Performance and Bundle Size
Performance and bundle-size figures should be measured on the actual build and target devices before being included as project claims.

Recommended measurements:
- ECDH key-pair generation and shared-secret derivation
- HKDF derivation
- AES-GCM encryption and decryption for representative record sizes
- QR rendering and camera decoding
- End-to-end registration and scan flows
- Initial download size and offline startup time
Record the device, browser version, build configuration, and test method alongside any reported numbers.
9. Known Non-Goals
The hackathon prototype is not intended to provide:
- Responder credential issuance or revocation
- Key escrow or guaranteed recovery
- Trusted access audit logs
- Multi-device synchronization
- Post-quantum cryptography
- A complete legal consent or regulatory compliance framework
- Protection against a compromised device, browser, or privileged extension
See [SECURITY.md](./SECURITY.md) for the threat model, limitations, and production-hardening checklist.
Emergency Medical Vault is a hackathon prototype. Do not use it to store real patient data or rely on it for emergency care without qualified security, clinical, and legal review.