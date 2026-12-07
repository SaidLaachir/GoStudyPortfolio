# 🎓 GoStudyPortfolio (SecurePortfolio DApp)

> **Decentralized, Encrypted Academic & Professional Portfolio Management on zkSync Era Sepolia & IPFS**  
> *Developed for the Blockchain Technology Module — ENIAD Berkane (IRSI Engineering Track)*

---

## 📖 Overview (For Non-Technical Visitors)

### What is GoStudyPortfolio?
Traditional hiring relies on emailing PDFs (CVs, diplomas, transcripts) or uploading them to centralized job portals. This creates major risks:
* **Document Forgery:** Resumes and grades can be altered without recruiters noticing.
* **Privacy Leaks:** Sensitive personal data (ID cards, transcripts) sits unencrypted on third-party servers.
* **Zero Access Control:** Once you send your CV, you cannot revoke a company's access to it.

**GoStudyPortfolio** solves this by putting **students in complete control** of their career credentials:
1. **Lock & Seal (Encryption):** Before leaving your computer, your documents are bundled and locked in a digital vault (`AES-256-GCM`) that only you—and recruiters you explicitly choose—can open.
2. **Decentralized Storage (IPFS):** Your locked vault is stored on a global peer-to-peer network (IPFS via Pinata) so it cannot be lost or censored.
3. **Digital Fingerprint on Blockchain (zkSync Era):** A unique mathematical fingerprint (`Keccak-256`) and storage address (`CID`) are recorded on the **zkSync Era** blockchain. If even a single comma in your file is altered, the fingerprint changes and fraud is immediately detected.
4. **Instant Permission & Revocation:** With one click in your crypto wallet (MetaMask), you can grant a recruiter access to verify your file—and revoke their access at any time.

---

## 🏗️ System Architecture (Technical Deep-Dive)

### End-to-End Cryptographic & Web3 Flow

```mermaid
sequenceDiagram
    autonumber
    actor C as Candidate (Student)
    participant Local as Local / Browser Crypto Engine
    participant IPFS as IPFS (Pinata)
    participant SC as SecurePortfolio.sol (zkSync Sepolia)
    actor R as Recruiter

    Note over C,Local: 1. Packaging & Client-Side Encryption
    C->>Local: Assemble Candidate_Dossier/ (JSON + PDFs)
    Local->>Local: Compress to candidate-dossier.zip
    Local->>Local: Encrypt via AES-256-GCM (256-bit Key + IV + AuthTag)
    Local-->>C: Output candidate-dossier.enc & candidate-key.hex

    Note over Local,IPFS: 2. Decentralized Storage & Hashing
    Local->>IPFS: Upload & Pin candidate-dossier.enc
    IPFS-->>Local: Return Content Identifier (CID)
    Local->>Local: Compute Keccak-256(candidate-dossier.enc)

    Note over C,SC: 3. On-Chain Portfolio Anchoring
    C->>SC: createPortfolio(ipfsCID, portfolioHash)
    SC-->>C: Emit PortfolioCreated (Version, Timestamp)

    Note over C,R: 4. Access Granting & Revocation
    C->>SC: authorizeRecruiter(recruiterAddress)
    SC-->>C: Emit RecruiterAuthorized (true)
    C-->>R: Securely transmit candidate-key.hex (Off-Chain)
    
    opt Revoke Access Later
        C->>SC: revokeRecruiter(recruiterAddress)
        SC-->>C: Emit RecruiterRevoked (false)
    end
```

```mermaid
sequenceDiagram
    autonumber
    actor R as Recruiter
    participant SC as SecurePortfolio.sol (zkSync Sepolia)
    participant IPFS as IPFS Gateway / Pinata
    participant Local as Local / Browser Crypto Engine

    Note over R,SC: 1. Authorization Check & Metadata Retrieval
    R->>SC: isRecruiterAuthorized(candidateAddress, recruiterAddress)
    SC-->>R: Returns true
    R->>SC: getPortfolio(candidateAddress)
    SC-->>R: Return (ipfsCID, onChainHash, createdAt, updatedAt, version)

    Note over R,IPFS: 2. Encrypted File Download
    R->>IPFS: Fetch encrypted blob via ipfsCID
    IPFS-->>R: Download candidate-dossier.enc

    Note over R,Local: 3. Integrity Verification & Decryption
    R->>Local: Compute local Keccak-256(candidate-dossier.enc)
    R->>SC: isPortfolioHashValid(candidateAddress, localHash)
    SC-->>R: Returns true (Zero-Gas Integrity Confirmed)
    
    opt Optional On-Chain Audit Log
        R->>SC: verifyPortfolio(candidateAddress, localHash)
        SC-->>R: Emit PortfolioVerified event
    end

    R->>Local: Decrypt candidate-dossier.enc using shared AES-256-GCM key
    Local-->>R: Extract candidate-dossier-decrypted.zip (JSON + PDFs)
```


```mermaid
sequenceDiagram
    autonumber
    actor Admin as Blockchain Administrator
    participant Remix as Remix IDE / Hardhat
    participant MM as MetaMask (zkSync Sepolia - ID 300)
    participant SC as SecurePortfolio.sol (On-Chain)
    participant Exp as zkSync Sepolia Block Explorer

    Note over Admin,MM: 1. Compilation & Deployment
    Admin->>Remix: Write & compile SecurePortfolio.sol (^0.8.20)
    Admin->>MM: Connect Admin Wallet on zkSync Era Sepolia (Chain ID: 300)
    Remix->>MM: Request deployment signature
    MM->>SC: Deploy bytecode (msg.sender set as admin/owner)
    SC-->>Admin: Return Contract Address & Deployment Tx Hash

    Note over Admin,SC: 2. Role & Contract Governance
    opt Assign Secondary Admin / Institutional Verifier
        Admin->>SC: grantAdminRole(operatorAddress)
        SC-->>Admin: Emit AdminRoleGranted
    end

    opt Emergency Security Pause
        Admin->>SC: pauseContract() / unpauseContract()
        SC-->>Admin: Emit ContractPaused / ContractUnpaused
    end

    Note over Admin,Exp: 3. System Monitoring & Audit
    Admin->>Exp: Monitor PortfolioCreated, RecruiterAuthorized & PortfolioVerified logs
    Exp-->>Admin: Full immutable audit trail
```


### Layer-by-Layer Architecture Breakdown

| Layer | Technology | Role & Security Responsibility |
| :--- | :--- | :--- |
| **Smart Contract** | Solidity `^0.8.20` (`SecurePortfolio.sol`) | Stores metadata (`CID`, `bytes32` hash, version, timestamps) and enforces Role-Based Access Control (`authorizeRecruiter`, `revokeRecruiter`). |
| **Blockchain Network** | zkSync Era Sepolia (Chain ID: `300`) | Ethereum Layer 2 ZK-Rollup testnet offering fast finality and low gas fees for portfolio state transitions. |
| **Decentralized Storage** | IPFS / Pinata | Hosts the encrypted binary blob (`candidate-dossier.enc`) addressed by content hash (`CID`). |
| **Confidentiality** | AES-256-GCM | Authenticated symmetric encryption applied locally before upload. Uses a 256-bit key, 12-byte random IV, and 16-byte Authentication Tag. |
| **Integrity** | Keccak-256 (`ethers.js`) | Computes a 32-byte cryptographic digest of the encrypted `.enc` file to detect tampering between IPFS storage and on-chain registration. |
| **Frontend DApp** | React + Ethers.js + MetaMask | Provides three dedicated dashboards: **Candidate**, **Recruiter**, and **Verification**. |

---

## 📁 Standard Candidate Dossier Structure

Every candidate portfolio follows a standardized directory layout before compression and encryption:

```text
Candidate_Dossier/
├── candidate-portfolio.json          # Structured profile, skills, education & metadata
├── 01_Personal_Documents/
│   ├── Identity_Document.pdf
│   └── CV.pdf
├── 02_Academic_Documents/
│   ├── Baccalaureate.pdf
│   ├── Enrollment_Certificate.pdf
│   ├── Transcript_S5.pdf
│   ├── Transcript_S6.pdf
│   └── Transcript_S7.pdf
├── 03_Internships/
│   └── Internship_Certificate.pdf
├── 04_Motivation/
│   ├── Cover_Letter.pdf
│   └── Motivation_Letter.pdf
└── 05_Projects/
    ├── IoT_Project.pdf
    ├── Cloud_Project.pdf
    └── Blockchain_Project.pdf
```

---

## 🛠️ Smart Contract Specification (`SecurePortfolio.sol`)

| Function | Caller | Visibility | Description |
| :--- | :--- | :--- | :--- |
| `createPortfolio(string _ipfsCID, bytes32 _portfolioHash)` | Candidate | `external` | Registers or updates a candidate's encrypted dossier CID and Keccak-256 hash, incrementing the version. |
| `authorizeRecruiter(address _recruiter)` | Candidate | `external` | Grants a recruiter wallet permission to read portfolio metadata. |
| `revokeRecruiter(address _recruiter)` | Candidate | `external` | Revokes a recruiter's access immediately. |
| `isRecruiterAuthorized(address _candidate, address _recruiter)` | Anyone | `external view` | Returns `true` if `_recruiter` is currently authorized by `_candidate`. |
| `getPortfolio(address _candidate)` | Candidate / Authorized Recruiter | `external view` | Returns `(ipfsCID, portfolioHash, createdAt, updatedAt, version)`. Reverts with `"Recruiter not authorized"` otherwise. |
| `isPortfolioHashValid(address _candidate, bytes32 _hash)` | Anyone | `external view` | Gas-free verification comparing a locally computed Keccak-256 hash against the on-chain hash. |
| `verifyPortfolio(address _candidate, bytes32 _hash)` | Authorized Recruiter | `external` | Emits an on-chain audit event (`PortfolioVerified`) recording the verification. |

---

## 🚀 Quick Start & Installation Guide

### Prerequisites
* **Node.js** (v18+ recommended)
* **MetaMask** browser extension configured for **zkSync Era Sepolia**:
  * **Network Name:** `zkSync Era Sepolia Testnet`
  * **RPC URL:** `https://sepolia.era.zksync.dev`
  * **Chain ID:** `300`
  * **Currency Symbol:** `ETH`
  * **Block Explorer:** `https://sepolia.explorer.zksync.io`
* **Pinata Account** (API JWT or Web Dashboard for IPFS pinning)

### Step 1: Smart Contract Deployment (Remix IDE)
1. Open [Remix IDE](https://remix.ethereum.org/) and load `contracts/SecurePortfolio.sol`.
2. Compile using Solidity compiler `0.8.20`.
3. Under **Deploy & Run Transactions**, select **Injected Provider - MetaMask** (ensure MetaMask is on **zkSync Era Sepolia**, Chain ID `300`).
4. Click **Deploy** and save the **Contract Address** and **Transaction Hash**.

### Step 2: CLI Encryption & Hashing (`scripts/`)
```bash
cd scripts
npm install
node encrypt.js      # Compresses Candidate_Dossier/ -> candidate-dossier.enc + candidate-key.hex
node hash-file.js    # Outputs 0x... Keccak-256 hash of candidate-dossier.enc
```
> ⚠️ **Security Warning:** Never commit `candidate-key.hex` or upload it to IPFS/Blockchain.

### Step 3: Run the Web3 Frontend (`frontend/`)
```bash
cd frontend
npm install
# Update src/config/contractConfig.js with your deployed contract address
npm run dev
```

---

## 🧪 End-to-End Validation Scenario

| Step | Actor | Action | Expected Result |
| :---: | :--- | :--- | :--- |
| **1** | Candidate | Build `Candidate_Dossier/` + JSON | Complete structured dossier |
| **2** | Candidate | Encrypt via `AES-256-GCM` | `candidate-dossier.enc` + `candidate-key.hex` |
| **3** | Candidate | Upload `.enc` to Pinata IPFS | Pinned `CID` retrieved |
| **4** | Candidate | Call `createPortfolio(CID, hash)` | Transaction confirmed on zkSync Sepolia (`v1`) |
| **5** | Candidate | Call `authorizeRecruiter(Recruiter)` | `isRecruiterAuthorized` returns `true` |
| **6** | Recruiter | Call `getPortfolio(Candidate)` | Retrieves CID, hash, and version |
| **7** | Recruiter | Download `.enc` & verify `Keccak-256` | `isPortfolioHashValid` returns `true` |
| **8** | Recruiter | Decrypt using shared AES key | `candidate-dossier-decrypted.zip` extracted |
| **9** | Candidate | Call `revokeRecruiter(Recruiter)` | `isRecruiterAuthorized` returns `false` |
| **10** | Recruiter | Retry `getPortfolio(Candidate)` | Reverts with `"Recruiter not authorized"` |