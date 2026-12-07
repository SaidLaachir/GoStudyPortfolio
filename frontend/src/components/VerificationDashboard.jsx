import React, { useState } from "react";
import { computeKeccak256 } from "../utils/cryptoBrowser";

export default function VerificationDashboard({ contract }) {
  const [candidateAddress, setCandidateAddress] = useState("");
  const [hashToVerify, setHashToVerify] = useState("");
  const [publicInfo, setPublicInfo] = useState(null);
  const [verificationResult, setVerificationResult] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");

  const handleLocalFileHash = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const buffer = await file.arrayBuffer();
    const digest = computeKeccak256(buffer);
    setHashToVerify(digest);
  };

  const handleVerifyHash = async () => {
    if (!contract) {
      setStatusMessage("Connect MetaMask to query zkSync Era Sepolia.");
      return;
    }
    try {
      setStatusMessage("Querying smart contract...");
      const info = await contract.getPortfolioPublicInfo(candidateAddress.trim());
      setPublicInfo({
        exists: info[0],
        version: Number(info[1]),
        updatedAt: Number(info[2]) > 0 ? new Date(Number(info[2]) * 1000).toLocaleString() : "N/A"
      });

      if (!info[0]) {
        setVerificationResult(false);
        setStatusMessage("No portfolio registered for this candidate address.");
        return;
      }

      if (hashToVerify.trim()) {
        const isValid = await contract.isPortfolioHashValid(
          candidateAddress.trim(),
          hashToVerify.trim()
        );
        setVerificationResult(isValid);
        setStatusMessage(
          isValid
            ? "Cryptographic verification succeeded: file matches on-chain record."
            : "Verification failed: provided Keccak-256 hash does not match."
        );
      } else {
        setVerificationResult(null);
        setStatusMessage("Public portfolio version metadata loaded.");
      }
    } catch (err) {
      setStatusMessage(`Verification error: ${err.reason || err.message}`);
    }
  };

  const handleLogAuditEvent = async () => {
    if (!contract || !candidateAddress || !hashToVerify) return;
    try {
      setStatusMessage("Recording verification audit event on-chain...");
      const tx = await contract.verifyPortfolio(candidateAddress.trim(), hashToVerify.trim());
      await tx.wait();
      setStatusMessage(`Audit event PortfolioVerified emitted! Tx: ${tx.hash}`);
    } catch (err) {
      setStatusMessage(`Audit transaction failed: ${err.reason || err.message}`);
    }
  };

  return (
    <div className="dashboard-container">
      <h2>Verification Dashboard â€” Public & Cryptographic Integrity Audit</h2>

      {statusMessage && <div className="status-banner">{statusMessage}</div>}

      <section className="card">
        <h3>Verify Encrypted Dossier Integrity (Zero-Gas Check)</h3>

        <label>Candidate Ethereum Address</label>
        <input
          type="text"
          placeholder="0xCandidateAddress..."
          value={candidateAddress}
          onChange={(e) => setCandidateAddress(e.target.value)}
        />

        <label>Upload Encrypted File (candidate-dossier.enc) to Compute Hash Automatically</label>
        <input type="file" accept=".enc" onChange={handleLocalFileHash} />

        <label>Or Paste Keccak-256 Hash Directly (bytes32)</label>
        <input
          type="text"
          placeholder="0x..."
          value={hashToVerify}
          onChange={(e) => setHashToVerify(e.target.value)}
        />

        <div className="btn-row">
          <button className="btn btn-primary" onClick={handleVerifyHash}>
            Verify Hash & Version (Free View Call)
          </button>
          <button className="btn btn-secondary" onClick={handleLogAuditEvent}>
            Record On-Chain Audit Event (verifyPortfolio)
          </button>
        </div>

        {publicInfo && (
          <div className="info-box">
            <p><strong>Portfolio Registered:</strong> {publicInfo.exists ? "Yes" : "No"}</p>
            <p><strong>Current Version:</strong> v{publicInfo.version}</p>
            <p><strong>Last Updated:</strong> {publicInfo.updatedAt}</p>
          </div>
        )}

        {verificationResult !== null && (
          <div className={verificationResult ? "verify-box valid" : "verify-box invalid"}>
            <strong>
              {verificationResult
                ? "AUTHENTIC â€” Keccak-256 Digest Matches On-Chain Record"
                : "TAMPERED / MISMATCH â€” Hash Does Not Match On-Chain Record"}
            </strong>
          </div>
        )}
      </section>
    </div>
  );
}
