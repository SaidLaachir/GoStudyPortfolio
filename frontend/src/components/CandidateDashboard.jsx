import React, { useState } from "react";
import { packageAndEncryptDossier } from "../utils/cryptoBrowser";
import { uploadEncryptedFileToPinata } from "../utils/pinataService";

const INSTITUTIONS = [
  "École Nationale de l'Intelligence Artificielle et du Digital (ENIAD) - Berkane",
  "École Nationale de l'Ingénierie Alimentaire (ENIA) - Berkane",
  "Faculté des Sciences de la Société de Berkane (FSSB)"
];

const SPECIALITIES = [
  "Ingénierie Réseaux et Sécurité Informatique (IRSI)",
  "Intelligence Artificielle (IA)",
  "Robotique et Objets Connectés (ROC)",
  "Génie Informatique (GINF)"
];

const CATEGORIES = [
  "01_Personal_Documents",
  "02_Academic_Documents",
  "03_Internships",
  "04_Motivation",
  "05_Projects"
];

export default function CandidateDashboard({ contract, account }) {
  const [profile, setProfile] = useState({
    fullName: "Casual Candidate",
    email: "casual.candidate@ump.ac.ma",
    institution: INSTITUTIONS[0],
    program: SPECIALITIES[0],
    skills: "Solidity, zkSync Era, Cryptography, React"
  });

  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0]);
  const [filesByCategory, setFilesByCategory] = useState({
    "01_Personal_Documents": [],
    "02_Academic_Documents": [],
    "03_Internships": [],
    "04_Motivation": [],
    "05_Projects": []
  });

  const [encryptedResult, setEncryptedResult] = useState(null);
  const [pinataJwt, setPinataJwt] = useState("");
  const [ipfsCid, setIpfsCid] = useState("");
  const [onChainHash, setOnChainHash] = useState("");
  const [onChainPortfolio, setOnChainPortfolio] = useState(null);

  const [recruiterAddr, setRecruiterAddr] = useState("");
  const [recruiterStatus, setRecruiterStatus] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e) => {
    const newFiles = Array.from(e.target.files);
    if (!newFiles.length) return;
    setFilesByCategory((prev) => ({
      ...prev,
      [selectedCategory]: [...prev[selectedCategory], ...newFiles]
    }));
    e.target.value = "";
  };

  const removeFile = (category, index) => {
    setFilesByCategory((prev) => ({
      ...prev,
      [category]: prev[category].filter((_, idx) => idx !== index)
    }));
  };

  const handleEncryptDossier = async () => {
    try {
      setLoading(true);
      setStatusMsg("Packaging ZIP archive and encrypting locally with AES-256-GCM...");

      const portfolioJson = {
        candidateWallet: account || "0x0000000000000000000000000000000000000000",
        fullName: profile.fullName,
        email: profile.email,
        institution: profile.institution,
        program: profile.program,
        skills: profile.skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        generatedAt: new Date().toISOString()
      };

      const result = await packageAndEncryptDossier(portfolioJson, filesByCategory);
      setEncryptedResult(result);
      setOnChainHash(result.keccak256Hash);
      setStatusMsg(
        "Dossier encrypted locally! Download candidate-key.hex and upload candidate-dossier.enc to IPFS."
      );
    } catch (err) {
      console.error(err);
      setStatusMsg(`Encryption failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const downloadBlob = (data, filename, mimeType = "application/octet-stream") => {
    const blob = new Blob([data], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadToPinata = async () => {
    if (!encryptedResult) {
      setStatusMsg("Encrypt your dossier first before uploading to IPFS.");
      return;
    }
    if (!pinataJwt.trim()) {
      setStatusMsg("Enter your Pinata JWT token, or upload candidate-dossier.enc manually on Pinata and paste the CID.");
      return;
    }

    try {
      setLoading(true);
      setStatusMsg("Uploading encrypted dossier binary to IPFS via Pinata...");
      const cid = await uploadEncryptedFileToPinata(
        encryptedResult.encryptedBytes,
        "candidate-dossier.enc",
        pinataJwt.trim()
      );
      setIpfsCid(cid);
      setStatusMsg(`Pinned to IPFS successfully! CID: ${cid}`);
    } catch (err) {
      console.error(err);
      setStatusMsg(`Pinata upload failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterPortfolio = async () => {
    if (!contract) {
      setStatusMsg("Connect MetaMask on zkSync Era Sepolia with a configured CONTRACT_ADDRESS.");
      return;
    }
    if (!ipfsCid.trim() || !onChainHash.trim()) {
      setStatusMsg("Both IPFS CID and Keccak-256 hash are required.");
      return;
    }

    try {
      setLoading(true);
      setStatusMsg("Submitting createPortfolio transaction to zkSync Era Sepolia...");
      const tx = await contract.createPortfolio(ipfsCid.trim(), onChainHash.trim());
      await tx.wait();
      setStatusMsg(`Portfolio anchored on-chain! Transaction hash: ${tx.hash}`);
      await handleLoadMyPortfolio();
    } catch (err) {
      console.error(err);
      setStatusMsg(`On-chain registration failed: ${err.reason || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadMyPortfolio = async () => {
    if (!contract || !account) return;
    try {
      setLoading(true);
      const [cid, hash, createdAt, updatedAt, version] = await contract.getPortfolio(account);
      setOnChainPortfolio({
        cid,
        hash,
        createdAt: new Date(Number(createdAt) * 1000).toLocaleString(),
        updatedAt: new Date(Number(updatedAt) * 1000).toLocaleString(),
        version: Number(version)
      });
      setStatusMsg("Loaded active on-chain portfolio metadata.");
    } catch (err) {
      console.error(err);
      setStatusMsg(`Could not load portfolio: ${err.reason || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleAuthorizeRecruiter = async () => {
    if (!contract || !recruiterAddr.trim()) return;
    try {
      setLoading(true);
      setStatusMsg("Authorizing recruiter on zkSync Era Sepolia...");
      const tx = await contract.authorizeRecruiter(recruiterAddr.trim());
      await tx.wait();
      setRecruiterStatus(true);
      setStatusMsg(`Recruiter ${recruiterAddr.trim()} authorized!`);
    } catch (err) {
      console.error(err);
      setStatusMsg(`Authorization failed: ${err.reason || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleRevokeRecruiter = async () => {
    if (!contract || !recruiterAddr.trim()) return;
    try {
      setLoading(true);
      setStatusMsg("Revoking recruiter access on zkSync Era Sepolia...");
      const tx = await contract.revokeRecruiter(recruiterAddr.trim());
      await tx.wait();
      setRecruiterStatus(false);
      setStatusMsg(`Recruiter ${recruiterAddr.trim()} revoked!`);
    } catch (err) {
      console.error(err);
      setStatusMsg(`Revocation failed: ${err.reason || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckRecruiter = async () => {
    if (!contract || !account || !recruiterAddr.trim()) return;
    try {
      const authorized = await contract.isRecruiterAuthorized(account, recruiterAddr.trim());
      setRecruiterStatus(authorized);
      setStatusMsg(
        authorized
          ? "Status check: Recruiter IS currently authorized."
          : "Status check: Recruiter is NOT authorized."
      );
    } catch (err) {
      console.error(err);
      setStatusMsg(`Check failed: ${err.reason || err.message}`);
    }
  };

  const totalAttachedFiles = Object.values(filesByCategory).reduce(
    (sum, arr) => sum + arr.length,
    0
  );

  return (
    <div className="dashboard-container">
      <h2>Candidate Dashboard — Dossier Creation, Encryption &amp; Access Governance</h2>

      {statusMsg && <div className="status-banner">{statusMsg}</div>}

      <div className="grid-2">
        {/* 1. Dossier Assembly & Local Encryption */}
        <section className="card">
          <h3>1. Assemble Dossier &amp; Client-Side AES-256-GCM Encryption</h3>

          <label>Full Name</label>
          <input
            type="text"
            value={profile.fullName}
            onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
          />

          <label>Academic Email</label>
          <input
            type="email"
            value={profile.email}
            onChange={(e) => setProfile({ ...profile, email: e.target.value })}
          />

          <label>Institution</label>
          <select
            value={profile.institution}
            onChange={(e) => setProfile({ ...profile, institution: e.target.value })}
          >
            {INSTITUTIONS.map((inst) => (
              <option key={inst} value={inst}>
                {inst}
              </option>
            ))}
          </select>

          <label>Speciality / Track</label>
          <select
            value={profile.program}
            onChange={(e) => setProfile({ ...profile, program: e.target.value })}
          >
            {SPECIALITIES.map((spec) => (
              <option key={spec} value={spec}>
                {spec}
              </option>
            ))}
          </select>

          <label>Key Skills (comma-separated)</label>
          <input
            type="text"
            value={profile.skills}
            onChange={(e) => setProfile({ ...profile, skills: e.target.value })}
          />

          <hr />

          <label>Attach PDF Documents by Category ({totalAttachedFiles} attached)</label>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat} ({filesByCategory[cat].length} files)
              </option>
            ))}
          </select>

          <input
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.json"
            multiple
            onChange={handleFileChange}
            style={{ marginTop: "0.6rem" }}
          />

          {totalAttachedFiles > 0 && (
            <ul className="doc-list">
              {CATEGORIES.map((cat) =>
                filesByCategory[cat].map((file, idx) => (
                  <li key={`${cat}-${idx}`}>
                    <span>
                      <strong>{cat}:</strong> {file.name}
                    </span>
                    <button
                      type="button"
                      className="btn-small"
                      onClick={() => removeFile(cat, idx)}
                    >
                      Remove
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleEncryptDossier}
            disabled={loading}
          >
            Encrypt Dossier (AES-256-GCM)
          </button>

          {encryptedResult && (
            <div className="crypto-output">
              <p>
                <strong>Keccak-256 Hash:</strong>{" "}
                <code>{encryptedResult.keccak256Hash}</code>
              </p>
              <p>
                <strong>Secret AES-256 Key (Keep Private!):</strong>{" "}
                <code className="secret-key">{encryptedResult.aesKeyHex}</code>
              </p>
              <div className="btn-row">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    downloadBlob(encryptedResult.encryptedBytes, "candidate-dossier.enc")
                  }
                >
                  Download candidate-dossier.enc
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() =>
                    downloadBlob(
                      encryptedResult.aesKeyHex,
                      "candidate-key.hex",
                      "text/plain"
                    )
                  }
                >
                  Download candidate-key.hex
                </button>
              </div>
            </div>
          )}
        </section>

        {/* 2. IPFS Storage & Blockchain Anchoring */}
        <section className="card">
          <h3>2. Decentralized Storage (IPFS) &amp; Blockchain Anchoring</h3>

          <label>Pinata JWT Token (optional — for direct browser upload)</label>
          <input
            type="password"
            placeholder="eyJhbGciOiJIUzI1NiIs..."
            value={pinataJwt}
            onChange={(e) => setPinataJwt(e.target.value)}
          />

          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleUploadToPinata}
            disabled={loading || !encryptedResult}
          >
            Upload .enc to IPFS (Pinata)
          </button>

          <hr />

          <label>IPFS Content Identifier (CID)</label>
          <input
            type="text"
            placeholder="bafybeig... or Qm..."
            value={ipfsCid}
            onChange={(e) => setIpfsCid(e.target.value)}
          />

          <label>Keccak-256 Encrypted File Hash (bytes32)</label>
          <input
            type="text"
            placeholder="0x..."
            value={onChainHash}
            onChange={(e) => setOnChainHash(e.target.value)}
          />

          <div className="btn-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleRegisterPortfolio}
              disabled={loading}
            >
              Register / Update Portfolio on zkSync Sepolia
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleLoadMyPortfolio}
              disabled={loading || !contract}
            >
              Load My On-Chain Portfolio
            </button>
          </div>

          {onChainPortfolio && (
            <div className="info-box">
              <p>
                <strong>Active Version:</strong> v{onChainPortfolio.version}
              </p>
              <p>
                <strong>Stored CID:</strong> <code>{onChainPortfolio.cid}</code>
              </p>
              <p>
                <strong>Stored Hash:</strong> <code>{onChainPortfolio.hash}</code>
              </p>
              <p>
                <strong>Last Updated:</strong> {onChainPortfolio.updatedAt}
              </p>
            </div>
          )}
        </section>
      </div>

      {/* 3. Recruiter Access Control */}
      <section className="card">
        <h3>3. Recruiter Access Control &amp; Revocation</h3>
        <label>Recruiter Wallet Address</label>
        <input
          type="text"
          placeholder="0xRecruiterAddress..."
          value={recruiterAddr}
          onChange={(e) => setRecruiterAddr(e.target.value)}
        />

        <div className="btn-row">
          <button
            type="button"
            className="btn btn-success"
            onClick={handleAuthorizeRecruiter}
            disabled={loading || !contract}
          >
            Authorize Recruiter
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleRevokeRecruiter}
            disabled={loading || !contract}
          >
            Revoke Recruiter
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={handleCheckRecruiter}
            disabled={loading || !contract}
          >
            Check isRecruiterAuthorized()
          </button>
        </div>

        {recruiterStatus !== null && (
          <div className={`verify-box ${recruiterStatus ? "valid" : "invalid"}`}>
            <strong>
              {recruiterStatus
                ? "AUTHORIZED (true) — Recruiter can access your IPFS CID & hash"
                : "NOT AUTHORIZED (false) — Recruiter access is blocked"}
            </strong>
          </div>
        )}
      </section>
    </div>
  );
}