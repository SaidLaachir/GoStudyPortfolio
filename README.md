# GoStudyPortfolio — Decentralized & Encrypted Academic Credential Registry

> **"Sovereign Credentials. Cryptographically Sealed, Globally Verified."**

* **Institution:** Université Mohammed Premier (UMP) — École Nationale de l'Intelligence Artificielle et du Digital (ENIAD), Berkane
* **Academic Track:** Ingénierie Réseaux et Sécurité Informatique (IRSI)
* **Module:** Technologie Blockchain & Applications Décentralisées (Web3)
* **Author:** Said Laachir
* **Target Network:** zkSync Era Sepolia Testnet (Layer 2 ZK-Rollup — Chain ID `300`)
* **Storage & Cryptography:** IPFS (Pinata) + Client-Side `AES-256-GCM` + `Keccak-256`

---

## Sommaire (Table of Contents)

1. [Introduction & Context](#1-introduction--context)

   - [The "Why": Problem Statement & Motivation](#11-the-why-problem-statement--motivation)

   - [High-Level Overview of Project Components](#12-high-level-overview-of-project-components)

2. [Development Stack & Technical Architecture](#2-development-stack--technical-architecture)

   - [Technologies & Libraries Used](#21-technologies--libraries-used)

   - [IPFS & Decentralized Storage (Pinata)](#22-ipfs--decentralized-storage-pinata)

   - [Cryptographic Architecture: AES-256-GCM & Keccak-256](#23-cryptographic-architecture-aes-256-gcm--keccak-256)

3. [Project Repository Structure](#3-project-repository-structure)

   - [Directory Tree](#31-directory-tree)

   - [Exhaustive File-by-File Technical Reference](#32-exhaustive-file-by-file-technical-reference)

4. [System Actors, Governance & Interaction Diagrams](#4-system-actors-governance--interaction-diagrams)

   - [Actor 1: Candidate (Student / Alumni)](#41-actor-1-candidate-student--alumni)

   - [Actor 2: Recruiter / HR Team](#42-actor-2-recruiter--hr-team)

   - [Actor 3: Public Verifier / Academic Auditor](#43-actor-3-public-verifier--academic-auditor)

   - [Actor 4: Blockchain Administrator](#44-actor-4-blockchain-administrator)

5. [Installation & Local Setup Guidelines](#5-installation--local-setup-guidelines)

   - [Prerequisites](#51-prerequisites)
   - [Step 1: Clone the Repository from GitHub](#52-step-1-clone-the-repository-from-github)
   - [Step 2: Install CLI Cryptography Dependencies](#53-step-2-install-cli-cryptography-dependencies)
   - [Step 3: Deploy the Smart Contract on zkSync Era Sepolia](#54-step-3-deploy-the-smart-contract-on-zksync-era-sepolia)
   - [Step 4: Install & Launch the React Web3 Frontend](#55-step-4-install--launch-the-react-web3-frontend)

6. [Real-World End-to-End Usage Guide by Role & Phase](#6-real-world-end-to-end-usage-guide-by-role--phase)
   - [Phase 1: Candidate Dossier Assembly, Encryption & On-Chain Anchoring](#phase-1-candidate-dossier-assembly-encryption--on-chain-anchoring)
   - [Phase 2: Candidate Access Authorization](#phase-2-candidate-access-authorization)
   - [Phase 3: Recruiter Discovery, Integrity Check & Local Decryption](#phase-3-recruiter-discovery-integrity-check--local-decryption)
   - [Phase 4: Public / Third-Party Integrity Audit](#phase-4-public--third-party-integrity-audit)
   - [Phase 5: Recruiter Revocation & Portfolio Versioning](#phase-5-recruiter-revocation--portfolio-versioning)
   - [Phase 6: Administrator Security & Circuit-Breaker Governance](#phase-6-administrator-security--circuit-breaker-governance)

---

## 1. Introduction & Context

**GoStudyPortfolio** is a decentralized Web3 application (DApp) engineered to let students and graduates package, encrypt, store, verify, and selectively share their academic and professional dossiers—including identity records, diplomas, transcripts, internship certificates, motivation letters, and engineering project reports—without surrendering ownership of their sensitive personal data to centralized intermediaries.

## 1.1 The "Why": Problem Statement & Motivation

Traditional academic credential platforms and centralized job portals suffer from four structural flaws that GoStudyPortfolio directly resolves:

1. **Centralized Data Silos & Privacy Exposure:** Uploading unencrypted CVs, national IDs, and transcripts to centralized servers creates single points of failure vulnerable to data breaches, unauthorized scraping, and third-party monetization.
2. **Lack of Cryptographic Authenticity:** Standard PDF files attached to emails are trivially forged or altered. Recruiters have no mathematical way to prove that a transcript or diploma matches the exact version issued or certified at a specific timestamp.
3. **Permanent Loss of Access Control:** Once a candidate emails a folder of PDFs to an organization, they cannot revoke access if an application process ends or if consent is withdrawn.
4. **Why Hybrid Architecture (Blockchain + IPFS + Client-Side Encryption)?**
   * **Why not store PDFs directly on the blockchain?** Storing megabytes of PDF files on an EVM blockchain is prohibitively expensive in gas fees and permanently exposes private personal documents on a public ledger.
   * **Why not upload raw PDFs to IPFS?** IPFS is a public content-addressed network: anyone who discovers a Content Identifier (`CID`) can retrieve the file from any public IPFS gateway.
   * **The GoStudyPortfolio Solution:** The candidate's dossier is compressed and **encrypted locally on the client device (`AES-256-GCM`)** before leaving the browser or terminal. Only the opaque encrypted binary (`candidate-dossier.enc`) is pinned to **IPFS**, while only its `CID`, its **`Keccak-256` cryptographic fingerprint**, version metadata, and an explicit **recruiter allowlist** are recorded on **zkSync Era Sepolia**.

## 1.2 High-Level Overview of Project Components

The project is organized into four cohesive subsystems that work together seamlessly:

* **Smart Contract Layer (`contracts/SecurePortfolio.sol`):** Written in Solidity `^0.8.20` and deployed on zkSync Era Sepolia. Acts as the immutable registry, version tracker, integrity oracle, and role-based access control (RBAC) engine.
* **Command-Line Cryptographic Pipeline (`scripts/`):** Standalone Node.js utilities (`encrypt.js`, `hash-file.js`, `decrypt.js`) for deterministic archiving, `AES-256-GCM` encryption/decryption, and `Keccak-256` digest computation.
* **Standardized Dossier Schema (`sample-dossier/`):** Reference JSON metadata schema (`candidate-portfolio.json`) paired with a structured 5-category folder hierarchy (`01_Personal_Documents` through `05_Projects`).
* **Role-Isolated Web3 Frontend (`frontend/`):** A React + Vite + Ethers.js v6 application styled with the **UMP – ENIAD** institutional identity (`#2e120a`, `#ffffff`, `#a65b44`). It opens onto a dedicated **Role Selection Portal** that isolates workspaces for **Candidates**, **Recruiters**, **Public Verifiers**, and **Blockchain Administrators**.

---

## 2. Development Stack & Technical Architecture

## 2.1 Technologies & Libraries Used

| Layer | Technology / Library | Version / Spec | Purpose in GoStudyPortfolio |
| :--- | :--- | :--- | :--- |
| **Smart Contract** | Solidity | `^0.8.20` | Implements `SecurePortfolio.sol` (RBAC, versioning, hash validation, events, pause circuit breaker). |
| **Blockchain Network** | zkSync Era Sepolia | Chain ID `300` | Ethereum Layer 2 ZK-Rollup testnet offering fast finality and low gas fees for portfolio registration and permission updates. |
| **Contract IDE** | Remix IDE | Web / EVM | Compilation, ABI export, and Injected Provider deployment via MetaMask. |
| **Web3 Provider** | Ethers.js | `v6.13.4` | Connects React to MetaMask (`BrowserProvider`), signs transactions, queries view functions, and computes `keccak256`. |
| **Frontend Framework** | React + Vite | React `18.3` / Vite `5.4` | Fast component-based Single Page Application (SPA) with role-isolated rendering. |
| **Browser Crypto** | Web Crypto API + `JSZip` | Native + `v3.10.1` | Builds ZIP archives in memory and performs native hardware-accelerated `AES-GCM` encryption/decryption without external servers. |
| **CLI Crypto & Zip** | Node.js `crypto` + `adm-zip` | Node `v18+` / `v0.5.16` | Command-line archiving, encryption, hashing, and decryption compatible byte-for-byte with the browser engine. |
| **Decentralized Storage** | IPFS via Pinata API | REST v3 / Gateway | Pins `candidate-dossier.enc` to IPFS (`pinFileToIPFS`) and retrieves encrypted binaries via CID. |

## 2.2 IPFS & Decentralized Storage (Pinata)

**IPFS (InterPlanetary File System)** is a peer-to-peer distributed file system that identifies files by their cryptographic content rather than a server location:

* **Content Addressing (`CID`):** When `candidate-dossier.enc` is uploaded to Pinata, IPFS hashes the file's contents to produce a unique **Content Identifier (`CID`)** (e.g., `bafybeig...`). If even a single bit of the encrypted archive changes, its `CID` changes completely.
* **Persistence via Pinning:** Unpinned nodes on IPFS may garbage-collect cached files over time. **Pinata** acts as an IPFS pinning service that guarantees `candidate-dossier.enc` remains permanently available and retrievable across public gateways (`https://gateway.pinata.cloud/ipfs/<CID>`).
* **Zero Plaintext Exposure:** Because encryption happens strictly on the candidate's machine *before* upload, Pinata nodes and IPFS gateway operators only ever see random-looking ciphertext.

## 2.3 Cryptographic Architecture: AES-256-GCM & Keccak-256

GoStudyPortfolio implements a **hybrid authenticated encryption and integrity verification scheme** shared identically between the Node.js CLI scripts and the React browser engine:

1. **Archive Packaging:** `candidate-portfolio.json` and all categorized PDF folders are bundled into a single binary `ZIP` stream.
2. **Confidentiality & Authenticity (`AES-256-GCM`):**
   * **Key Generation:** A cryptographically secure pseudo-random generator (`crypto.randomBytes(32)` in Node.js / `window.crypto.getRandomValues(new Uint8Array(32))` in the browser) generates a **256-bit (32-byte) secret key**, exported as a 64-character hexadecimal string (`candidate-key.hex`).
   * **Initialization Vector (`IV`):** A fresh **96-bit (12-byte) random nonce/IV** is generated for every encryption operation to prevent replay or pattern leakage.
   * **Galois/Counter Mode (`GCM`):** Encrypts the ZIP payload and produces a **128-bit (16-byte) Authentication Tag**. During decryption, if the wrong AES key is entered or if a single byte of the ciphertext was altered, GCM verification fails immediately and aborts decryption.
3. **Deterministic Binary Container Format (`candidate-dossier.enc`):**
   Both `scripts/encrypt.js` and `frontend/src/utils/cryptoBrowser.js` pack the output using the exact same byte layout so files encrypted in the terminal can be decrypted in the browser (and vice versa):

```text
   +--------------------+---------------------------+---------------------------------------+
   |   12-byte IV       |   16-byte GCM Auth Tag    |   N-byte AES-256-GCM Ciphertext       |
   |   (bytes 0..11)    |   (bytes 12..27)          |   (bytes 28..end)                     |
   +--------------------+---------------------------+---------------------------------------+
```

**On-Chain Integrity Anchoring (Keccak-256):** The exact bytes of candidate-dossier.enc are hashed with Keccak-256 (the native Ethereum/zkSync hash function) to produce a 32-byte digest (bytes32, e.g., 0x9f3c...).This digest is stored on-chain alongside the IPFS CID. Anyone verifying the dossier recomputes Keccak-256 on the downloaded .enc file and compares it against the smart contract's stored portfolioHash.

**Off-Chain Key Exchange:** candidate-key.hex is never written to IPFS or the blockchain. The candidate shares the hex key directly with an authorized recruiter via a private off-chain channel (encrypted messaging, email, or in-person QR/key handoff).

## 3. Project Repository Structure

### 3.1 Directory Tree

```text
GoStudyPortfolio/
├── .gitignore
├── README.md
├── contracts/
│   └── SecurePortfolio.sol
├── scripts/
│   ├── package.json
│   ├── encrypt.js
│   ├── hash-file.js
│   └── decrypt.js
├── sample-dossier/
│   └── Candidate_Dossier/
│       ├── candidate-portfolio.json
│       ├── 01_Personal_Documents/
│       ├── 02_Academic_Documents/
│       ├── 03_Internships/
│       ├── 04_Motivation/
│       └── 05_Projects/
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── public/
    │   └── ump-logo.png
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── config/
        │   ├── contractConfig.js
        │   └── SecurePortfolioABI.json
        ├── utils/
        │   ├── cryptoBrowser.js
        │   └── pinataService.js
        ├── components/
        │   ├── RoleLanding.jsx
        │   ├── Navbar.jsx
        │   ├── CandidateDashboard.jsx
        │   ├── RecruiterDashboard.jsx
        │   ├── VerificationDashboard.jsx
        │   └── AdminDashboard.jsx
        └── styles/
            └── App.css
```

### 3.2 Exhaustive File-by-File Technical Reference
| File / Folder Path | What It Contains | Exact Technical Role in the System |
| :--- | :--- | :--- |
| `.gitignore` | Git exclusion patterns (`node_modules/`, `.env`, `*.enc`, `*.hex`, `*.zip`, `dist/`). | Prevents secret AES keys (`candidate-key.hex`), unencrypted archives, and build artifacts from ever being committed to GitHub. |
| `README.md` | Complete architectural documentation, diagrams, setup manual, and role usage guide. | Serves as the primary technical reference for developers, evaluators, and users. |
| `contracts/SecurePortfolio.sol` | Solidity `^0.8.20` smart contract with structs (`Portfolio`, `PortfolioVersion`), mappings, RBAC modifiers, and events. | Core decentralized backend deployed on zkSync Era Sepolia. Manages portfolio creation/versioning, recruiter authorization/revocation, hash validation, audit events, and admin pause controls. |
| `scripts/package.json` | Node.js manifest declaring `"adm-zip": "^0.5.16"` and `"ethers": "^6.13.4"`. | Configures dependencies for running the standalone cryptographic scripts in `scripts/`. |
| `scripts/encrypt.js` | Node.js script using `fs`, `crypto`, and `AdmZip`. | Compresses `sample-dossier/Candidate_Dossier/` into `candidate-dossier.zip`, generates a random 256-bit key and 12-byte IV, encrypts via `aes-256-gcm`, and writes `candidate-dossier.enc` and `candidate-key.hex`. |
| `scripts/hash-file.js` | Node.js script importing `keccak256` from ethers. | Reads the exact raw bytes of `candidate-dossier.enc` and prints its `0x...` Keccak-256 hash to be anchored on-chain. |
| `scripts/decrypt.js` | Node.js script using `crypto.createDecipheriv("aes-256-gcm", ...)` and `AdmZip`. | Splits `candidate-dossier.enc` into IV, AuthTag, and ciphertext, verifies authenticity using `candidate-key.hex`, and extracts the original folder to `scripts/decrypted-output/`. |
| `sample-dossier/Candidate_Dossier/` | Standardized dossier directory with `candidate-portfolio.json` and 5 document subfolders (01 to 05). | Provides the canonical folder structure expected by both the CLI encryption pipeline and recruiter extraction workflows. |
| `frontend/index.html` | HTML5 root template mounting `<div id="root">` and loading `/src/main.jsx`. | Entry document served by Vite on `http://localhost:5173`. |
| `frontend/package.json` | Frontend manifest (`react`, `react-dom`, `ethers`, `jszip`, `vite`, `@vitejs/plugin-react`). | Manages frontend dependencies and dev / build / preview npm scripts. |
| `frontend/vite.config.js` | Vite bundler configuration enabling the React plugin on port 5173. | Compiles JSX and ES modules for fast local development and production bundling. |
| `frontend/public/ump-logo.png` | Static institutional logo image for Université Mohammed Premier – ENIAD. | Displayed inside the top-right institutional badge across the landing portal and workspace headers (falls back cleanly to an UMP / ENIAD crest if absent). |
| `frontend/src/main.jsx` | React DOM root renderer importing `App.jsx` and `styles/App.css`. | Bootstraps the React component tree inside `index.html`. |
| `frontend/src/App.jsx` | Root state controller managing `account`, `chainId`, `contract`, `isAdmin`, and `selectedRole`. | Initializes MetaMask (`BrowserProvider`), handles network switching to Chain ID 300, renders `RoleLanding` initially, and isolates the active dashboard once a role is chosen. |
| `frontend/src/config/contractConfig.js` | Exports `CONTRACT_ADDRESS`, `ZKSYNC_SEPOLIA_CONFIG` (RPC, Chain ID `0x12c` / 300, Explorer URL), and `CONTRACT_ABI`. | Central configuration file linking the React frontend to your deployed `SecurePortfolio.sol` instance. |
| `frontend/src/config/SecurePortfolioABI.json` | Human-readable JSON ABI listing all functions and events of `SecurePortfolio.sol`. | Enables Ethers.js v6 to encode smart contract calls and decode returned tuples and structs. |
| `frontend/src/utils/cryptoBrowser.js` | Browser cryptographic utilities (`packageAndEncryptDossier`, `computeKeccak256`, `decryptDossierPayload`). | Implements in-browser ZIP packaging, Web Crypto AES-GCM encryption/decryption (`[12B IV][16B Tag][Ciphertext]`), and Keccak-256 hashing. |
| `frontend/src/utils/pinataService.js` | IPFS integration helpers (`uploadEncryptedFileToPinata`, `fetchEncryptedFileFromIPFS`). | Uploads `.enc` blobs directly to Pinata via JWT bearer authentication and downloads encrypted files from IPFS gateways by CID. |
| `frontend/src/components/RoleLanding.jsx` | Institutional Role Selection Portal with UMP–ENIAD hero banner, slogan, and 4 role cards. | Enforces clean role isolation at entry so Candidates, Recruiters, Verifiers, and Admins only load their dedicated workspace. |
| `frontend/src/components/Navbar.jsx` | Workspace top navigation bar with `← Switch Role`, active role pill, network checker, wallet pill, and UMP logo. | Provides persistent session status, one-click zkSync Sepolia network switching, and role-switching navigation. |
| `frontend/src/components/CandidateDashboard.jsx` | Candidate UI for profile/PDF assembly, client-side encryption, Pinata upload, on-chain registration, and recruiter access management. | Implements the complete student workflow (`createPortfolio`, `authorizeRecruiter`, `revokeRecruiter`, `isRecruiterAuthorized`). |
| `frontend/src/components/RecruiterDashboard.jsx` | Recruiter UI for authorized lookup, IPFS download, Keccak-256 verification, and local AES-256-GCM decryption. | Implements the HR workflow (`getPortfolio`, `isPortfolioHashValid`, local decryption, and file extraction). |
| `frontend/src/components/VerificationDashboard.jsx` | Public & third-party audit UI for zero-gas hash checks and on-chain audit logging. | Allows any auditor to drop an `.enc` file, compute its hash, check `getPortfolioPublicInfo` / `isPortfolioHashValid`, or emit `verifyPortfolio`. |
| `frontend/src/components/AdminDashboard.jsx` | Governance UI for contract owner and technical administrators. | Reads `owner()`, `paused()`, and `admins()`, and executes `pauseContract()`, `unpauseContract()`, `grantAdminRole()`, and `revokeAdminRole()`. |
| `frontend/src/styles/App.css` | Institutional stylesheet built on `#2e120a` (deep mahogany), `#ffffff` (pure white), and `#a65b44` (terracotta). | Defines responsive grids, cards, role badges, validation banners, and UMP–ENIAD visual branding. |

## 4. System Actors, Governance & Interaction DiagramsGoStudyPortfolio enforces strict separation of duties across four distinct actors.

### 4.1 Actor 1: Candidate (Student / Alumni)

**Who They Are:** The student or graduate who owns the academic credentials, personal identification documents, internship certificates, and engineering project reports.

**Allowed Actions:**
- Assemble structured JSON metadata and attach categorized PDF documents.
- Encrypt the dossier locally using AES-256-GCM and generate candidate-dossier.enc + candidate-key.hex.
- Upload candidate-dossier.enc to IPFS (Pinata) to obtain a CID.
- Register a new portfolio (v1) or publish updated versions (v2, v3, ...) via createPortfolio(ipfsCID, portfolioHash).
- Explicitly authorize specific recruiter wallet addresses (authorizeRecruiter) and revoke them at any time (revokeRecruiter).
- Query their own portfolio metadata and version history (getPortfolio, getPortfolioHistory).

**Restrictions:**
- Cannot modify or delete historical versions once anchored on-chain (immutable audit trail).
- Cannot bypass the contract's emergency pause state (whenNotPaused).
- Cannot execute administrator functions (pauseContract, grantAdminRole).

```mermaid
sequenceDiagram
    actor Candidate
    participant Browser as DApp Frontend (Web Crypto)
    participant Pinata as IPFS / Pinata
    participant Contract as SecurePortfolio.sol (zkSync)

    Candidate->>Browser: Fill JSON profile & attach PDFs
    Browser->>Browser: Zip + Encrypt (AES-256-GCM) -> .enc + key.hex
    Browser->>Browser: Compute Keccak-256(candidate-dossier.enc)
    Browser-->>Candidate: Download candidate-key.hex (Keep Secret)
    Browser->>Pinata: Upload candidate-dossier.enc
    Pinata-->>Browser: Return IPFS CID (bafy...)
    Candidate->>Contract: createPortfolio(CID, portfolioHash)
    Contract-->>Candidate: Emit PortfolioCreated / PortfolioUpdated (v1)
    Candidate->>Contract: authorizeRecruiter(recruiterAddress)
    Contract-->>Candidate: Emit RecruiterAuthorized
    Candidate-->>Recruiter: Share candidate-key.hex off-chain
```

### 4.2 Actor 2: Recruiter / HR Team

**Who They Are:** Human resources officers, technical recruiters, or admissions committees evaluating a candidate's application.

**Allowed Actions:**
Check whether they hold active permission for a candidate (isRecruiterAuthorized).
Retrieve the candidate's active ipfsCID, portfolioHash, timestamps, and version via getPortfolio(candidateAddress) (only while authorized).
Download candidate-dossier.enc from IPFS and verify its Keccak-256 hash on-chain (isPortfolioHashValid).
Decrypt candidate-dossier.enc locally in their browser using the candidate-key.hex shared off-chain by the candidate, and inspect/download the extracted JSON and PDFs.

**Restrictions:**
Zero Access Without Permission: Calling getPortfolio or getPortfolioHistory without candidate authorization reverts with "Recruiter not authorized".
Instant Revocation: As soon as a candidate calls revokeRecruiter, subsequent metadata queries fail immediately.
Cannot Decrypt Without Off-Chain Key: Even if a recruiter previously copied an IPFS CID, they cannot decrypt any new version encrypted with a new AES-256 key unless the candidate shares that new key.

```mermaid
sequenceDiagram
    actor Recruiter
    participant Browser as DApp Frontend
    participant Contract as SecurePortfolio.sol (zkSync)
    participant IPFS as IPFS Gateway

    Recruiter->>Contract: getPortfolio(candidateAddress)
    alt Recruiter is Authorized
        Contract-->>Recruiter: Return (ipfsCID, portfolioHash, version)
        Recruiter->>IPFS: Fetch candidate-dossier.enc via ipfsCID
        IPFS-->>Browser: Return encrypted binary bytes
        Browser->>Browser: Recompute local Keccak-256 hash
        Browser->>Contract: isPortfolioHashValid(candidate, localHash)
        Contract-->>Browser: true (Authentic / Untampered)
        Recruiter->>Browser: Paste candidate-key.hex (shared off-chain)
        Browser->>Browser: Decrypt AES-256-GCM & verify AuthTag
        Browser-->>Recruiter: Display & download extracted PDFs + JSON
    else Recruiter Not Authorized or Revoked
        Contract-->>Recruiter: Revert ("Recruiter not authorized")
    end
```

### 4.3 Actor 3: Public Verifier / Academic Auditor

**Who They Are:** Any third party (institution registrar, scholarship board, employer, or automated verifier) who possesses a candidate's wallet address and a copy of candidate-dossier.enc (or its Keccak-256 hash) and wants to verify its authenticity without needing access to the decrypted PDFs.

**Allowed Actions:**
Query non-sensitive portfolio existence, current version number, and last update timestamp via getPortfolioPublicInfo(candidateAddress).
Compute the Keccak-256 digest of an .enc file locally and run a zero-gas integrity check via isPortfolioHashValid(candidateAddress, hash).
Optionally record a permanent, timestamped verification audit log on-chain via verifyPortfolio(candidateAddress, hash) (emits PortfolioVerified).

**Restrictions:**
Blind Verification Only: Cannot view the ipfsCID via getPortfolio unless explicitly authorized as a recruiter, and cannot decrypt the dossier contents without the secret AES-256 key.

```mermaid
flowchart LR
    Auditor[Public Verifier / Auditor] -->|1. Upload .enc or paste hash| UI[Verification Dashboard]
    UI -->|2. Compute Keccak-256| Hash[0x... Digest]
    Hash -->|3. Free view call| Check["isPortfolioHashValid(candidate, hash)"]
    Check -->|Match / Mismatch| Result[Authentic / Tampered Verdict]
    UI -.->|4. Optional audit tx| Event["verifyPortfolio() -> Emit PortfolioVerified"]
```

### 4.4 Actor 4: Blockchain Administrator

**Who They Are:** The technical operator / institution account that deployed SecurePortfolio.sol (owner) and any secondary operators granted administrator privileges (admins).

**Allowed Actions:**
Inspect contract health (owner(), paused(), admins(address)).
Trigger an emergency circuit breaker (pauseContract()) to halt state-changing transactions (createPortfolio, authorizeRecruiter, revokeRecruiter, verifyPortfolio) if a critical issue or security incident arises.
Resume normal operations (unpauseContract()).
Grant or revoke secondary technical administrator roles (grantAdminRole, revokeAdminRole) — restricted exclusively to owner.

**Restrictions:**
Zero Access to Private Data: Administrators cannot read encrypted files on IPFS, cannot retrieve AES-256 keys, cannot forge a candidate's portfolio hash, and cannot override a candidate's recruiter authorization list.

```mermaid
flowchart TD
    Admin[Blockchain Administrator] --> CheckRole{Verify Role}
    CheckRole -->|owner| ManageAdmins["grantAdminRole() / revokeAdminRole()"]
    CheckRole -->|owner or admin| CircuitBreaker["pauseContract() / unpauseContract()"]
    CircuitBreaker -->|paused = true| Halted[Blocks state-changing writes via whenNotPaused]
    CircuitBreaker -->|paused = false| Active[Normal DApp Operations]
    Admin -.->|Restricted| NoData["Cannot decrypt dossiers or alter candidate hashes"]
```

## 5. Installation & Local Setup Guidelines

### 5.1 PrerequisitesEnsure the following tools are installed on your workstation before cloning the project:
Node.js (v18 or v20+) and npm: Verify via node -v and npm -v.
Git: Verify via git --version.
MetaMask Browser Extension: Installed in Chrome, Brave, Edge, or Firefox, configured with zkSync Era Sepolia Testnet:

**Network Name:** zkSync Era Sepolia Testnet

**RPC URL:** https://sepolia.era.zksync.dev

**Chain ID:** 300

**Currency Symbol:** ETH

**Block Explorer:** https://sepolia.explorer.zksync.io

**zkSync Sepolia Testnet ETH: Fund your primary test wallet (Candidate) using a zkSync Era Sepolia faucet.

**Pinata Account** (Free Tier): Create an account at app.pinata.cloud to upload encrypted .enc files (or generate a Pinata JWT token for direct browser uploads).

### 5.2 Step 1: Clone the Repository from GitHub

Open a terminal (PowerShell, Command Prompt, or Bash) and clone the repository into your local workspace:

```bash
git clone https://github.com/SaidLaachir/GoStudyPortfolio.git
cd GoStudyPortfolio
```

### 5.3 Step 2: Install CLI Cryptography Dependencies

Navigate to the scripts/ folder and install adm-zip and ethers:

```bash
cd scripts
npm install
```

**Optional CLI Test:** Place sample PDF files inside sample-dossier/Candidate_Dossier/01_Personal_Documents/ (and the other subfolders), then test the CLI pipeline:

```bash
node encrypt.js
node hash-file.js
node decrypt.js
```

`encrypt.js` generates candidate-dossier.zip, candidate-dossier.enc, and `candidate-key.hex`. `hash-file.js` prints the exact 0x... Keccak-256 digest of `candidate-dossier.enc`. `decrypt.js` verifies the GCM tag and extracts the restored folder to scripts/decrypted-output/.

### 5.4 Step 3: Deploy the Smart Contract on zkSync Era Sepolia
- Open Remix IDE.
- Create a new file named SecurePortfolio.sol and paste the complete source code from contracts/SecurePortfolio.sol.
- Open the Solidity Compiler tab, select compiler version 0.8.20, and click Compile SecurePortfolio.sol.
- Open MetaMask, switch to zkSync Era Sepolia (Chain ID 300), and select your Candidate / Deployer Account.
- In Remix, open the Deploy & Run Transactions tab, set Environment to Injected Provider - MetaMask, click Deploy, and confirm the transaction in MetaMask.
- Copy the Deployed Contract Address (0x...) from Remix's Deployed Contracts panel.
- Open frontend/src/config/contractConfig.js and replace the placeholder address with your newly deployed address:

```javascript
export const CONTRACT_ADDRESS = "0xYourDeployedContractAddressHere";
```

### 5.5 Step 4: Install & Launch the React Web3 Frontend
- Return to the repository root, move into frontend/, install dependencies, and start the Vite development server:

```bash
cd ../frontend
npm install
npm run dev
```

- Open http://localhost:5173/ in your browser. You will land on the GoStudyPortfolio Role Selection Portal.

## 6. Real-World End-to-End Usage Guide by Role & Phase

### Phase 1: Candidate Dossier Assembly, Encryption & On-Chain Anchoring

**Enter Workspace:** On the Role Selection Portal (http://localhost:5173/), click Enter Candidate Portal.

**Connect Wallet:** Click Connect MetaMask in the top-right bar using Account 1 (Candidate) on zkSync Era Sepolia.

**Build & Encrypt Dossier:**
- Fill in your Full Name, Academic Email, Institution (ENIAD - Berkane), Engineering Track (IRSI), and Key Skills.
- Select each folder category (01_Personal_Documents, 02_Academic_Documents, 03_Internships, 04_Motivation, 05_Projects) and attach your PDF documents.
- Click Encrypt Dossier (AES-256-GCM). The browser packages everything into a ZIP, encrypts it in memory, and displays your Keccak-256 hash (0x...) and 64-character AES-256 secret key.Click
- Download candidate-dossier.enc and Download candidate-key.hex (store candidate-key.hex safely offline).

**Store Encrypted Archive on IPFS:**
- Option A (In-Browser): Paste your Pinata JWT token and click Upload .enc to IPFS (Pinata) to populate the IPFS Content Identifier (CID) automatically.
- Option B (Pinata Web UI):
- Upload candidate-dossier.enc manually at app.pinata.cloud and paste the resulting CID (bafy...) into the CID field.

**Anchor on zkSync Era Sepolia:**
- Click Register / Update Portfolio on zkSync Sepolia and confirm the MetaMask transaction.
- Click Load My On-Chain Portfolio to verify that Version: v1, your CID, and your Keccak-256 hash are recorded on-chain.

### Phase 2: Candidate Access AuthorizationStill inside Candidate Portal (Account 1), scroll to 3. Recruiter Access Control & Revocation.
- Paste Account 2's Ethereum address (the Recruiter's wallet) into Recruiter Wallet Address.
- Click Authorize Recruiter and confirm the transaction in MetaMask.
- Verify permission status using Check isRecruiterAuthorized() — it returns AUTHORIZED (true).
- Share candidate-key.hex with the Recruiter via an encrypted off-chain channel.

### Phase 3: Recruiter Discovery, Integrity Check & Local Decryption

**Switch Role & Wallet:** Click ← Switch Role in the top bar, choose Enter Recruiter Portal, and switch MetaMask to Account 2 (Recruiter).

**Lookup Candidate:** Paste Account 1's wallet address into Candidate Wallet Address and click Fetch Portfolio Metadata.
- Because Account 2 is authorized, the smart contract returns the ipfsCID, on-chain Keccak-256 hash, Version, and timestamps.

**Download & Verify Integrity:**
- Click Download from IPFS & Verify Keccak-256 Integrity.
- The DApp downloads candidate-dossier.enc from IPFS, recomputes its local Keccak-256 digest, and verifies it against isPortfolioHashValid(). A green banner confirms VALID — Exact Match.

**Decrypt Locally:**
- Paste the 64-hex-character key from candidate-key.hex into Candidate Secret AES-256 Key and click Decrypt Dossier Locally.
- Download the complete decrypted ZIP archive or individual PDFs and inspect candidate-portfolio.json directly in the browser.

### Phase 4: Public / Third-Party Integrity AuditClick ← Switch Role and enter Verification Portal.
- Enter a candidate's Ethereum address and either upload a copy of candidate-dossier.enc (which computes its Keccak-256 hash automatically) or paste a 0x... digest directly.
- Click Verify Hash & Version (Free View Call) to run a zero-gas cryptographic authenticity check, or click Record On-Chain Audit Event (verifyPortfolio) to emit a permanent PortfolioVerified event on zkSync Era Sepolia.

### Phase 5: Recruiter Revocation & Portfolio Versioning

**Revoking Access:**
- Return to Candidate Portal (Account 1), enter Account 2's address, and click Revoke Recruiter.
- If Account 2 attempts to call Fetch Portfolio Metadata in the Recruiter Portal afterward, the smart contract immediately rejects the request (Recruiter not authorized).

**Updating a Portfolio (v2):**
- When a candidate adds a new transcript or project report, they re-encrypt the updated dossier, pin the new .enc file to IPFS, and call Register / Update Portfolio on zkSync Sepolia. The smart contract increments the portfolio version from v1 to v2 while preserving v1 in portfolioHistory.

### Phase 6: Administrator Security & Circuit-Breaker GovernanceEnter Blockchain Administrator from the Role Selection Portal using the deployer wallet (owner).
- View the contract owner address, operational status (ACTIVE or PAUSED), and admin privileges.
- In the event of an emergency or maintenance window, click Pause Smart Contract (Emergency) to suspend all state-mutating calls across the protocol, or grant/revoke secondary operator admin addresses via Grant Admin Role / Revoke Admin Role.
