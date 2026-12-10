import React, { useState } from "react";
import { computeKeccak256 } from "../utils/cryptoBrowser";

function normalizeBytes32(rawInput) {
  const trimmed = rawInput.trim();
  if (!trimmed) return "";
  const withPrefix = trimmed.startsWith("0x") || trimmed.startsWith("0X")
    ? `0x${trimmed.slice(2).toLowerCase()}`
    : `0x${trimmed.toLowerCase()}`;

  if (!/^0x[0-9a-f]{64}$/.test(withPrefix)) {
    throw new Error(
      "Invalid Keccak-256 format. Expected a 64-character hex digest (0x...) computed from candidate-dossier.enc."
    );
  }
  return withPrefix;
}

export default function VerificationDashboard({ contract }) {
  const [candidateAddress, setCandidateAddress] = useState("");
  const [selectedFileName, setSelectedFileName] = useState("");
  const [hashToVerify, setHashToVerify] = useState("");
  const [publicInfo, setPublicInfo] = useState(null);
  const [verificationResult, setVerificationResult] = useState(null);
  const [auditTxHash, setAuditTxHash] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLocalFileHash = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setSelectedFileName(file.name);
      const buffer = await file.arrayBuffer();
      const digest = computeKeccak256(buffer);
      setHashToVerify(digest);
      setVerificationResult(null);
      setStatusMessage(`Computed local Keccak-256 digest for "${file.name}".`);
    } catch (err) {
      setStatusMessage(`Could not read file: ${err.message}`);
    }
  };

  const handleVerifyHash = async () => {
    if (!contract) {
      setStatusMessage("Connect MetaMask to query zkSync Era Sepolia.");
      return;
    }
    const cleanCandidate = candidateAddress.trim();
    if (!cleanCandidate) {
      setStatusMessage("Enter the Candidate's Ethereum wallet address.");
      return;
    }

    try {
      setLoading(true);
      setAuditTxHash("");
      setStatusMessage("Querying SecurePortfolio registry on zkSync Era Sepolia...");

      const info = await contract.getPortfolioPublicInfo(cleanCandidate);
      const exists = Boolean(info[0]);
      const version = Number(info[1]);
      const updatedAt =
        Number(info[2]) > 0 ? new Date(Number(info[2]) * 1000).toLocaleString() : "N/A";

      setPublicInfo({ exists, version, updatedAt });

      if (!exists) {
        setVerificationResult(false);
        setStatusMessage("No portfolio is registered for this candidate address.");
        return;
      }

      if (hashToVerify.trim()) {
        const normalizedHash = normalizeBytes32(hashToVerify);
        setHashToVerify(normalizedHash);

        const isValid = await contract.isPortfolioHashValid(cleanCandidate, normalizedHash);
        setVerificationResult(isValid);
        setStatusMessage(
          isValid
            ? "Cryptographic verification succeeded: file matches the on-chain record."
            : "Verification failed: provided Keccak-256 hash does not match the on-chain record."
        );
      } else {
        setVerificationResult(null);
        setStatusMessage(
          "Public portfolio metadata loaded. Upload candidate-dossier.enc or paste its 0x... hash to verify integrity."
        );
      }
    } catch (err) {
      setStatusMessage(`Verification error: ${err.reason || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleLogAuditEvent = async () => {
    if (!contract) {
      setStatusMessage("Connect MetaMask to record an on-chain audit event.");
      return;
    }
    const cleanCandidate = candidateAddress.trim();
    if (!cleanCandidate || !hashToVerify.trim()) {
      setStatusMessage("Enter both the Candidate address and a valid Keccak-256 hash first.");
      return;
    }

    try {
      setLoading(true);
      const normalizedHash = normalizeBytes32(hashToVerify);
      setHashToVerify(normalizedHash);

      setStatusMessage("Recording PortfolioVerified audit event on zkSync Era Sepolia...");
      const tx = await contract.verifyPortfolio(cleanCandidate, normalizedHash);
      await tx.wait();
      setAuditTxHash(tx.hash);
      setStatusMessage("Audit event PortfolioVerified emitted on-chain!");
    } catch (err) {
      setStatusMessage(`Audit transaction failed: ${err.reason || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-container">
      <h2>Verification Dashboard — Public &amp; Cryptographic Integrity Audit</h2>

      {statusMessage && <div className="status-banner">{statusMessage}</div>}

      <div className="grid-2">
        {/* Left Card: Inputs & Actions */}
        <section className="card">
          <h3>1. Audit Parameters &amp; Local Hashing</h3>

          <label>Candidate Ethereum Wallet Address</label>
          <input
            type="text"
            placeholder="0xCandidateAddress..."
            value={candidateAddress}
            onChange={(e) => setCandidateAddress(e.target.value)}
          />

          <label>Upload Encrypted Archive (candidate-dossier.enc)</label>
          <div
            style={{
              border: "1.5px dashed #a65b44",
              background: "#faf7f5",
              borderRadius: "8px",
              padding: "0.85rem",
              marginTop: "0.35rem",
              marginBottom: "0.9rem"
            }}
          >
            <input type="file" accept=".enc" onChange={handleLocalFileHash} />
            {selectedFileName && (
              <p style={{ margin: "0.5rem 0 0", fontSize: "0.85rem", color: "#2e120a" }}>
                <strong>Loaded Archive:</strong> {selectedFileName}
              </p>
            )}
          </div>

          <label>Keccak-256 Digest (bytes32 — auto-filled or pasted)</label>
          <input
            type="text"
            placeholder="0x9a7f8aa25fa7bcb155893c08fe89a09d..."
            value={hashToVerify}
            onChange={(e) => setHashToVerify(e.target.value)}
          />

          <div className="btn-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleVerifyHash}
              disabled={loading}
            >
              Verify Hash &amp; Version (Free)
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleLogAuditEvent}
              disabled={loading || !hashToVerify.trim()}
            >
              Record On-Chain Audit Event
            </button>
          </div>
        </section>

        {/* Right Card: Structured Audit Report */}
        <section className="card">
          <h3>2. On-Chain Registry &amp; Integrity Verdict</h3>

          {!publicInfo && verificationResult === null ? (
            <div
              style={{
                background: "#faf7f5",
                border: "1px solid #e6d8d2",
                borderRadius: "8px",
                padding: "1.25rem",
                color: "#5c4943",
                fontSize: "0.92rem"
              }}
            >
              Enter a candidate&apos;s wallet address and upload their{" "}
              <code>candidate-dossier.enc</code> archive (or paste its <code>0x...</code>{" "}
              Keccak-256 hash) to inspect on-chain version history and verify file authenticity
              without exposing private documents.
            </div>
          ) : (
            <>
              {publicInfo && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                    gap: "0.75rem",
                    marginBottom: "1rem"
                  }}
                >
                  <div
                    style={{
                      background: "#faf7f5",
                      border: "1px solid #e2d5cf",
                      borderRadius: "8px",
                      padding: "0.85rem"
                    }}
                  >
                    <span style={{ fontSize: "0.75rem", color: "#7a5c53", fontWeight: 600 }}>
                      REGISTRY STATUS
                    </span>
                    <div
                      style={{
                        fontSize: "1.05rem",
                        fontWeight: 700,
                        color: publicInfo.exists ? "#1f6e43" : "#a12622",
                        marginTop: "0.2rem"
                      }}
                    >
                      {publicInfo.exists ? "Registered" : "Not Found"}
                    </div>
                  </div>

                  <div
                    style={{
                      background: "#faf7f5",
                      border: "1px solid #e2d5cf",
                      borderRadius: "8px",
                      padding: "0.85rem"
                    }}
                  >
                    <span style={{ fontSize: "0.75rem", color: "#7a5c53", fontWeight: 600 }}>
                      ACTIVE VERSION
                    </span>
                    <div
                      style={{
                        fontSize: "1.05rem",
                        fontWeight: 700,
                        color: "#2e120a",
                        marginTop: "0.2rem"
                      }}
                    >
                      {publicInfo.exists ? `v${publicInfo.version}` : "—"}
                    </div>
                  </div>

                  <div
                    style={{
                      background: "#faf7f5",
                      border: "1px solid #e2d5cf",
                      borderRadius: "8px",
                      padding: "0.85rem"
                    }}
                  >
                    <span style={{ fontSize: "0.75rem", color: "#7a5c53", fontWeight: 600 }}>
                      LAST ANCHORED
                    </span>
                    <div
                      style={{
                        fontSize: "0.9rem",
                        fontWeight: 600,
                        color: "#2e120a",
                        marginTop: "0.25rem"
                      }}
                    >
                      {publicInfo.updatedAt}
                    </div>
                  </div>
                </div>
              )}

              {hashToVerify && (
                <div className="info-box" style={{ marginBottom: "1rem" }}>
                  <p style={{ margin: 0, fontSize: "0.85rem" }}>
                    <strong>Evaluated Keccak-256 Digest:</strong>{" "}
                    <code style={{ wordBreak: "break-all" }}>{hashToVerify}</code>
                  </p>
                </div>
              )}

              {verificationResult !== null && (
                <div className={verificationResult ? "verify-box valid" : "verify-box invalid"}>
                  <strong>
                    {verificationResult
                      ? "AUTHENTIC — Keccak-256 Digest Matches On-Chain Record"
                      : "TAMPERED / MISMATCH — Hash Does Not Match On-Chain Record"}
                  </strong>
                  <p style={{ margin: "0.4rem 0 0", fontSize: "0.85rem" }}>
                    {verificationResult
                      ? "Zero bit-level alteration detected since the candidate anchored this dossier on zkSync Era Sepolia."
                      : "Ensure you uploaded candidate-dossier.enc (not candidate-key.hex) and selected the latest version."}
                  </p>
                </div>
              )}

              {auditTxHash && (
                <div className="info-box" style={{ marginTop: "0.9rem" }}>
                  <strong>On-Chain Audit Receipt:</strong>{" "}
                  <code style={{ wordBreak: "break-all" }}>{auditTxHash}</code>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}