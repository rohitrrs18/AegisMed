Here’s a cleaned-up, GitHub-ready `docs/SECURITY.md`. I corrected formatting and softened claims that depend on the actual implementation—especially around XSS, offline behavior, key extractability, and authorization.

# Security & Threat Model — Emergency Medical Vault

> Emergency Medical Vault (EMV) is a hackathon prototype of an offline-first medical-record vault. This document describes its intended security properties, known limitations, and production-hardening requirements. It is not a security audit or a guarantee of safety.

## 1. Scope

### In scope

- Confidentiality of encrypted medical records
- Detection of ciphertext tampering
- Patient and responder key-based access
- Offline operation after the application has been installed or cached

### Out of scope

- Hardware-backed key storage or secure enclaves
- Responder credential issuance and revocation infrastructure
- Legal consent frameworks and regulatory compliance
- Multi-device synchronization and account recovery
- Post-quantum cryptography
- Protection against social engineering or a compromised device

## 2. Cryptographic Design

The prototype is designed around browser-native Web Crypto APIs.

| Primitive     | Parameters                                         | Intended purpose                                                                     |
| ------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------ |
| ECDH          | P-256 (`secp256r1`)                                | Derive a shared secret from one party’s private key and the other party’s public key |
| HKDF          | SHA-256                                            | Derive an encryption key from the ECDH shared secret                                 |
| AES-GCM       | 256-bit key, 96-bit IV, 128-bit authentication tag | Encrypt records and detect ciphertext tampering                                      |
| Random source | `crypto.getRandomValues()`                         | Generate cryptographic random values                                                 |

These are standardized cryptographic algorithms. Their use does not, by itself, prove that the application is secure. Correct key handling, payload construction, and implementation are also required.

### Design notes

- **ECDH P-256** is broadly supported by modern browsers and provides approximately 128-bit classical security.
- **HKDF** derives a key from the ECDH shared secret. The salt and `info` values should be defined as part of a versioned protocol.
- **AES-GCM** provides confidentiality and authenticated encryption. Decryption should fail if authenticated ciphertext or associated data has been modified.
- **Randomness** must come from the browser’s cryptographic random source, not `Math.random()`.

Example versioned HKDF context:

```
const HKDF_SALT = "EMV-HKDF-SALT-v1";
const HKDF_INFO = "EMV-AES-256-GCM-KEY-v1";
const AES_IV_BYTES = 12;
const AES_KEY_BITS = 256;
const AES_TAG_BITS = 128;
```

A fixed salt and `info` string are not substitutes for a reviewed key-derivation design. The protocol should specify exactly which fields are authenticated and how keys are derived.

## 3. Threat Model

### 3.1 Assets

| Asset                      | Sensitivity       | Intended storage                                    |
| -------------------------- | ----------------- | --------------------------------------------------- |
| Plaintext medical record   | Critical          | In memory while being entered or viewed             |
| Derived AES-GCM key        | Critical          | Temporary Web Crypto key handle                     |
| Patient ECDH private key   | High              | IndexedDB as a `CryptoKey`, if implemented that way |
| Responder ECDH private key | Critical          | IndexedDB and user-controlled backup, if enabled    |
| Ciphertext and IV          | Low by themselves | IndexedDB and QR payload                            |
| Public keys                | Public            | IndexedDB and QR payload                            |

The application should avoid persisting plaintext medical records unless a clearly documented feature requires it.

### 3.2 Threat matrix

| ID  | Attacker capability                               | Goal                                    | Expected result                                       | Notes                                                                                          |
| --- | ------------------------------------------------- | --------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| T1  | Photographs or copies a lock-screen QR            | Read the medical record                 | **Blocked if key agreement is correctly implemented** | The QR must not contain the required private key or plaintext.                                 |
| T2  | Steals the patient’s device                       | Read the vault                          | **Partially mitigated**                               | Device security, browser access, key extractability, and application state affect the outcome. |
| T3  | Runs script through XSS or a compromised origin   | Read or exfiltrate data                 | **Not reliably blocked**                              | CSP can reduce risk, but cannot make malicious same-origin script safe.                        |
| T4  | Observes network traffic                          | Intercept records                       | **Mitigated for offline use**                         | The initial app download and any online use still require appropriate transport security.      |
| T5  | Has no matching private key                       | Decrypt a copied QR                     | **Blocked by key agreement**                          | This assumes the cryptographic flow is implemented correctly.                                  |
| T6  | Has the authorized responder private key          | Decrypt a record                        | **Allowed by design**                                 | Possession of the key is the current authorization boundary.                                   |
| T7  | Modifies authenticated ciphertext                 | Alter the record undetectably           | **Detected on decryption**                            | AES-GCM authentication must be checked, and relevant metadata must be authenticated too.       |
| T8  | Replays an old QR                                 | Present stale information               | **Not prevented**                                     | A valid old payload may still decrypt.                                                         |
| T9  | Obtains a responder private key                   | Decrypt records protected for that key  | **Not mitigated**                                     | There is no revocation or key-rotation infrastructure in the prototype.                        |
| T10 | Patient loses their device or clears browser data | Recover the vault                       | **Recovery is limited**                               | Recovery depends on whether the required keys and backups remain available.                    |
| T11 | Uses side-channel or device-level attacks         | Recover secrets                         | **Out of scope**                                      | Browser and hardware protections reduce risk but are not a guarantee.                          |
| T12 | Has a cryptographically relevant quantum computer | Break P-256 ECDH                        | **Not mitigated**                                     | P-256 is not post-quantum secure.                                                              |
| T13 | Tricks a user into sharing a key                  | Obtain responder access                 | **Not mitigated**                                     | The prototype has no verified credential or anti-phishing system.                              |
| T14 | Uses a privileged browser extension               | Read site data or interact with the app | **Out of scope**                                      | Extensions with sufficient permissions may access site data or act through the page.           |

### 3.3 Confidence

Confidence depends on code review and testing, not only on the algorithm choice.

| Area                                               | Confidence                                  |
| -------------------------------------------------- | ------------------------------------------- |
| ECDH and AES-GCM when correctly used               | High                                        |
| QR confidentiality when private keys remain secret | High                                        |
| Device-theft resistance                            | Limited; depends on device and key handling |
| XSS resistance                                     | Not guaranteed                              |
| Replay prevention                                  | Not provided                                |
| Responder-key compromise containment               | Not provided                                |

## 4. Key Management

### 4.1 Patient key

The patient key pair is intended to support the patient side of the ECDH exchange.

- The private key should remain on the patient’s device.
- IndexedDB may store the key as a `CryptoKey`.
- The application should not export the patient private key unless a documented feature requires it.
- Deleting the vault should remove the stored key and associated encrypted data.

The precise key-generation and derivation sequence must match the implementation. Do not assume that a stored key is non-extractable unless its `extractable` property is set accordingly.

### 4.2 Responder key

The responder key pair is intended to support responder access.

- The private key is sensitive and must be protected.
- If export is supported, the exported JWK file must be treated like a password or other high-value secret.
- Regenerating a responder key may make existing records inaccessible unless a migration or re-encryption process exists.
- A public key alone does not establish that its owner is a legitimate responder.

### 4.3 Data that should not be persisted

The intended design is to avoid persisting:

- Plaintext medical records
- The derived AES-GCM key
- Unnecessary personal information

This must be verified in the implementation and browser storage. React state is temporary application memory, not a security boundary.

### 4.4 Production-hardening checklist

- Review key-generation, derivation, and export behavior against the implemented code.
- Use non-extractable private keys where compatible with the required workflow.
- Add an explicit, user-controlled, secure backup and recovery process.
- Add responder credential issuance, verification, revocation, and key rotation.
- Authenticate relevant payload metadata using AES-GCM additional authenticated data (AAD), or another reviewed mechanism.
- Add a timestamp and a clear stale-record warning.
- Add a reviewed consent and emergency-access policy.
- Conduct an independent security review and penetration test before any real-world deployment.

## 5. Known Limitations

The prototype does not currently claim to solve the following:

- **Responder credentialing:** A public key is not proof that a person is an authorized medical responder.
- **Revocation:** A compromised responder key cannot be revoked by the prototype.
- **Replay:** Old QR payloads may remain decryptable and may contain stale information.
- **Device compromise:** Malware, a compromised browser, or privileged extensions may access data while the app is in use.
- **Key extractability:** An extractable private key can be exported by code with access to that key.
- **Post-quantum security:** P-256 ECDH is not resistant to a sufficiently capable quantum computer.
- **Audit logging:** The prototype does not provide a trusted record of who accessed a vault and when.
- **Multi-device synchronization:** Vault data is stored locally unless a separate sync feature is implemented.
- **Recovery:** Losing the required keys or clearing browser storage may make a vault unrecoverable.
- **Legal and regulatory compliance:** The prototype has not been reviewed for HIPAA, GDPR, or other applicable requirements.
- **WebNFC support:** WebNFC is browser- and device-dependent, commonly limited to supported Android browsers. QR is the intended fallback.

These limitations do not necessarily prevent a hackathon demonstration, but they must be addressed before using real patient data.

## 6. Privacy Properties

These are intended properties and should be verified against the deployed build.

| Property                              | Intended status                                                                               |
| ------------------------------------- | --------------------------------------------------------------------------------------------- |
| No telemetry or analytics             | No telemetry or analytics should be added                                                     |
| No third-party scripts                | Avoid third-party scripts                                                                     |
| No server-side medical-record storage | Records are intended to remain on the device                                                  |
| No user accounts                      | No account system is required by the prototype                                                |
| Data minimization                     | Collect only information needed for the emergency use case                                    |
| Offline operation                     | Supported after required app assets are cached, if the service worker is configured correctly |
| Local deletion                        | Provide a clear way to delete local vault data                                                |
| Data portability                      | Responder-key export may be supported; exported keys are sensitive                            |

## 7. Regulatory Notes

This section is informational only and is not legal advice.

- **HIPAA (US):** Whether HIPAA applies depends on the entities, deployment, and handling of protected health information. Local storage alone does not establish compliance.
- **GDPR (EU):** Medical information can be special-category personal data. Keeping data on-device may support data minimization, but does not automatically establish compliance.
- **FDA / EU MDR:** Regulatory status depends on intended use, claims, and deployment. Do not claim the prototype is a medical device or “medical-grade” without appropriate review.

Consult qualified legal and regulatory professionals before any real-world deployment.

## 8. Responsible Disclosure

If you identify a security vulnerability:

1. Do not publish sensitive exploit details in a public issue.
2. Contact the project maintainers through the contact information listed in `README.md`.
3. Allow a reasonable period for coordinated review and remediation before public disclosure.

## 9. Verification Checklist

Reviewers can use these checks to validate the prototype’s stated behavior:

- Inspect IndexedDB and confirm that medical records are not stored as plaintext.
- Scan a lock-screen QR with a generic camera and confirm it does not reveal the medical record.
- Attempt to decrypt a copied payload without the required private key and confirm decryption fails.
- Disable Wi-Fi and cellular connectivity after the app is cached, then test the supported offline flows.
- Modify authenticated ciphertext and confirm AES-GCM decryption fails.
- Clear IndexedDB and reload the app; confirm the vault shows a safe empty state.
- Confirm that deletion removes the intended local data and keys.
- Review browser network activity to verify whether the deployed app makes any external requests.

These checks are useful demonstrations, not a substitute for a security audit.

---

**Emergency Medical Vault is a hackathon prototype. Do not store real patient data or rely on it for emergency care without a qualified security, clinical, and legal review.**

Add a concise executive summarySeparate current controls from recommendations