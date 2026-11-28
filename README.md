
# 🚨 Emergency Medical Vault

> **Zero-knowledge, offline-first medical records for first responders.**

Encrypted on your device. Accessible only to authorized responders with the appropriate cryptographic key. No internet required. No central server. No centralized database to breach.

![Status](https://img.shields.io/badge/status-hackathon--ready-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)
![PWA](https://img.shields.io/badge/PWA-offline--first-purple)
![Crypto](https://img.shields.io/badge/crypto-ECDH%20%2B%20AES--256--GCM-orange)

---

## 🎯 The Problem

In a road accident or medical emergency, an unconscious victim may be unable to tell paramedics:

- Blood type
- Allergies, such as penicillin
- Chronic conditions, such as diabetes or epilepsy
- Current medications, such as blood thinners

Their phone may be locked, making critical medical information inaccessible.

Existing Medical ID features can expose sensitive medical information to anyone who can access them, even when there is no emergency.

**Emergency Medical Vault addresses this gap** by providing an encrypted, offline-first way to share essential medical information with authorized first responders.

---

## 💡 How It Works

### System Overview

```text
┌─────────────────┐
│     PATIENT     │
│                 │
│  Medical Record │
│  + Private Key  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│     QR CODE     │
│                 │
│ Encrypted Data  │
│   Ciphertext    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│    RESPONDER    │
│                 │
│  Scans QR Code  │
│  Uses Private   │
│      Key        │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Medical Record │
│    Decrypted    │
│                 │
│ Authorized Only │
└─────────────────┘
```

A random scanner sees only encrypted data. An authorized responder with the appropriate private key can decrypt the medical record.

### Cryptographic Flow

1. **Patient:** Generates an ECDH P-256 key pair. The private key is stored in IndexedDB.

2. **Hospital/Responder:** Provides a trusted ECDH public key that is configured in the patient's vault.

3. **Key Derivation:** The patient derives an AES-256 encryption key using HKDF and the shared secret from `ECDH(patientPriv, responderPub)`.

4. **Encryption:** The medical record is encrypted using AES-256-GCM.

5. **QR Generation:** The encrypted payload is encoded into a QR code containing:

   ```json
   {
     "version": 1,
     "patientPub": "...",
     "iv": "...",
     "ciphertext": "..."
   }
   ```

6. **Responder:** Scans the QR code and derives the same AES key using `ECDH(responderPriv, patientPub)`.

7. **Decryption:** The responder decrypts the medical record locally using AES-256-GCM.

8. **Unauthorized Scanner:** Anyone without the appropriate private key sees only ciphertext.

**No network connection is required for encryption, QR generation, or decryption.**

---

## ✨ Features

- 🔐 **Real Cryptography:** WebCrypto API with ECDH P-256, HKDF, and AES-256-GCM.
- 📴 **Fully Offline:** Designed to work in airplane mode, tunnels, and disaster situations.
- 📱 **Progressive Web App:** Installable on supported Android and iOS devices.
- 🖼️ **Dynamic Lock-Screen QR:** Displays an encrypted QR code for emergency access.
- 📡 **WebNFC Support:** Tap-to-read functionality on supported Android browsers.
- 🎨 **Premium UI:** Modern interface built with Tailwind CSS, dark mode, and accessibility in mind.
- 🧠 **Zero Backend:** No application server or centralized database required.
- 💾 **Local Storage:** Private keys and vault data remain on the user's device.

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18 or later
- npm
- A modern browser with WebCrypto support

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/yourname/emergency-medical-vault.git

# 2. Navigate to the project directory
cd emergency-medical-vault

# 3. Install dependencies
npm install

# 4. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

> Replace `yourname` with your GitHub username and update the repository URL before publishing.



## 🗂️ Project Structure

```text
emergency-medical-vault/
├── src/
│   ├── app/
│   │   ├── page.tsx              # Landing page
│   │   ├── register/
│   │   │   └── page.tsx          # Patient vault creation
│   │   ├── vault/
│   │   │   └── page.tsx          # QR code display
│   │   ├── scan/
│   │   │   └── page.tsx          # QR scanning and decryption
│   │   └── responder/
│   │       └── page.tsx          # Responder key management
│   │
│   ├── lib/
│   │   ├── crypto.ts             # ECDH, HKDF, AES-GCM
│   │   ├── db.ts                 # IndexedDB wrapper
│   │   ├── qr.ts                 # QR encoding and decoding
│   │   └── nfc.ts                # WebNFC helpers
│   │
│   ├── components/
│   │   ├── ui/                   # Reusable UI components
│   │   ├── Navbar.tsx
│   │   ├── QRDisplay.tsx
│   │   └── QRScanner.tsx
│   │
│   └── types/
│       └── index.ts              # Shared TypeScript types
│
├── docs/
│   └── SECURITY.md               # Security and threat model
│
├── public/
│   ├── manifest.json             # PWA manifest
│   └── icons/                    # Application icons
│
├── next.config.js                # Next.js configuration
├── package.json
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.js
├── .gitignore
└── README.md
```

---

## 🧪 Tech Stack

| Layer | Technology |
| :--- | :--- |
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Cryptography | Native WebCrypto API |
| Key Exchange | ECDH P-256 |
| Key Derivation | HKDF |
| Encryption | AES-256-GCM |
| Storage | IndexedDB (`idb`) |
| QR Generation | `qrcode` |
| QR Scanning | `jsQR` |
| NFC | WebNFC API |
| Styling | Tailwind CSS |
| Icons | `lucide-react` |
| Hosting | Vercel |

**All dependencies are free and open-source.**

---

## 🔒 Security Notes

Emergency Medical Vault is designed with privacy and offline access as its primary goals.

- Private keys are stored locally in IndexedDB.
- Medical records are encrypted before being encoded into a QR code.
- No application backend or centralized medical database is required.
- No telemetry, analytics, or external application calls are intended.
- Content Security Policy headers are configured in `next.config.js`.
- The cryptographic implementation uses the browser's native WebCrypto API.

### Important Security Considerations

- The security of the system depends on correct key management and secure device storage.
- A compromised or unlocked device may expose sensitive medical information.
- QR codes contain encrypted data, but they can still be copied or photographed.
- A static QR code can be reused if it has not expired or been revoked.
- Offline access means that remote revocation and synchronization are not automatically available.
- Production use requires a complete security audit, appropriate key-rotation and revocation policies, and legal review.

See [`docs/SECURITY.md`](docs/SECURITY.md) for the security architecture and threat model.

> ⚠️ **Hackathon Prototype:** This project is a proof of concept and is not intended for production medical use. It must undergo professional security, clinical, and legal review before being used to handle real patient data.

---

## 📦 Deploy to Vercel

### Option 1: Deploy Using the Vercel CLI

```bash
# Install the Vercel CLI
npm install -g vercel

# Deploy the application
vercel
```

Follow the prompts to configure your deployment.

### Option 2: Deploy Through the Vercel Dashboard

1. Push the project to GitHub.
2. Open [Vercel](https://vercel.com/).
3. Import your GitHub repository.
4. Configure the project settings.
5. Deploy the application.

### Deployment Considerations

- Configure the application for HTTPS, which is required for many browser security features.
- Test the PWA installation and offline functionality after deployment.
- Verify that all cryptographic operations work without a network connection.
- Test QR scanning and NFC functionality on supported devices.

---

## 📄 License

This project is licensed under the MIT License.

See the [`LICENSE`](LICENSE) file for details.

---

<p align="center">
  Built with ❤️ for safer emergency medical response.
</p>
