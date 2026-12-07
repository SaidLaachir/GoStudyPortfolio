import React, { useState } from "react";
import { fetchEncryptedFileFromIPFS } from "../utils/pinataService";
import { computeKeccak256, decryptDossierPayload } from "../utils/cryptoBrowser";

export default function RecruiterDashboard({ contract, account }) {
  const [candidateAddress, setCandidateAddress] = useState("");
  const [portfolioMeta, setPortfolioMeta] = useState(null);
  const [encryptedBytes, setEncryptedBytes] = useState(null);
  const [localHash, setLocalHash] = useState("");
  const [hashValid, setHashValid] = useState(null);

  const [aesKeyHex, setAesKeyHex] = useState("");
  const [decryptedResult, setDecryptedResult] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleFetchAuthorizedPortfolio = async () => {
    if (!contract || !account) {
      setStatusMessage("Please connect your Recruiter MetaMask wallet first.");
      return;
    }
    try {
      setLoading(true);
      setPortfolioMeta(null);
      setDecryptedResult(null);
      setHashValid(null);
      setStatusMessage("Checking authorization and querying getPortfolio()...");

      const isAuth = await contract.isRecruiterAuthorized(candidateAddress.trim(), account);
      if (!isAuth && candidateAddress.trim().toLowerCase() !== account.toLowerCase()) {
        setStatusMessage("Access Denied: Recruiter not authorized by this candidate.");
        setLoading(false);
        return;
      }

      const data = await contract.getPortfolio(candidateAddress.trim());
      setPortfolioMeta({
        ipfsCID: data[0],
        portfolioHash: data[1],
        createdAt: new Date(Number(data[2]) * 1000).toLocaleString(),
        updatedAt: new Date(Number(data[3]) * 1000).toLocaleString(),
        version: Number(data[4])
      });
      setStatusMessage("Authorized portfolio metadata retrieved from zkSync Era Sepolia.");
    } catch (err) {
      setStatusMessage(`Access Error: ${err.reason || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadAndVerifyFromIPFS = async () => {
    if (!portfolioMeta) return;
    try {
      setLoading(true);
      setStatusMessage(`Fetching encrypted archive from IPFS (${portfolioMeta.ipfsCID})...`);
      const bytes = await fetchEncryptedFileFromIPFS(portfolioMeta.ipfsCID);
      setEncryptedBytes(bytes);

      const computed = computeKeccak256(bytes);
      setLocalHash(computed);

      const isValid = await contract.isPortfolioHashValid(candidateAddress.trim(), computed);
      setHashValid(isValid);

      setStatusMessage(
        isValid
          ? "Integrity Verified! Local Keccak-256 matches the on-chain hash."
          : "WARNING: File hash mismatch! Downloaded file may have been tampered with."
      );
    } catch (err) {
      setStatusMessage(`IPFS / Verification Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDecryptDossier = async () => {
    if (!encryptedBytes || !aesKeyHex.trim()) {
      setStatusMessage("Download the encrypted file and enter the candidate's AES-256 key.");
      return;
    }
    try {
      setLoading(true);
      setStatusMessage("Decrypting archive locally with AES-256-GCM...");
      const result = await decryptDossierPayload(encryptedBytes, aesKeyHex);
      setDecryptedResult(result);
      setStatusMessage("Dossier decrypted successfully!");
    } catch (err) {
      setStatusMessage(`Decryption failed: Invalid AES key or corrupted payload (${err.message})`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-container">
      <h2>Recruiter Dashboard â€” Authorized Access, Verification & Decryption</h2>

      {statusMessage && <div className="status-banner">{statusMessage}</div>}

      <section className="card">
        <h3>1. Lookup Authorized Candidate Portfolio</h3>
        <label>Candidate Wallet Address</label>
        <input
          type="text"
          placeholder="0xCandidateAddress..."
          value={candidateAddress}
          onChange={(e) => setCandidateAddress(e.target.value)}
        />
        <button className="btn btn-primary" onClick={handleFetchAuthorizedPortfolio} disabled={loading}>
          Fetch Portfolio Metadata
        </button>

        {portfolioMeta && (
          <div className="info-box">
            <p><strong>Version:</strong> v{portfolioMeta.version}</p>
            <p><strong>IPFS CID:</strong> <code>{portfolioMeta.ipfsCID}</code></p>
            <p><strong>On-Chain Keccak-256:</strong> <code>{portfolioMeta.portfolioHash}</code></p>
            <p><strong>Created At:</strong> {portfolioMeta.createdAt}</p>
            <p><strong>Updated At:</strong> {portfolioMeta.updatedAt}</p>

            <button
              className="btn btn-secondary"
              onClick={handleDownloadAndVerifyFromIPFS}
              disabled={loading}
            >
              Download from IPFS & Verify Keccak-256 Integrity
            </button>
          </div>
        )}

        {hashValid !== null && (
          <div className={hashValid ? "verify-box valid" : "verify-box invalid"}>
            <p><strong>Recomputed Local Hash:</strong> <code>{localHash}</code></p>
            <p>
              <strong>Integrity Status:</strong>{" "}
              {hashValid ? "VALID â€” Exact Match (0x...)" : "INVALID â€” Hash Mismatch"}
            </p>
          </div>
        )}
      </section>

      {encryptedBytes && (
        <section className="card">
          <h3>2. Local AES-256-GCM Decryption</h3>
          <label>Candidate Secret AES-256 Key (64 Hex Characters)</label>
          <input
            type="password"
            placeholder="Paste candidate-key.hex shared off-chain..."
            value={aesKeyHex}
            onChange={(e) => setAesKeyHex(e.target.value)}
          />
          <button className="btn btn-success" onClick={handleDecryptDossier} disabled={loading}>
            Decrypt Dossier Locally
          </button>

          {decryptedResult && (
            <div className="decrypted-panel">
              <a
                href={decryptedResult.zipBlobUrl}
                download="candidate-dossier-decrypted.zip"
                className="btn btn-primary"
              >
                Download Full Decrypted ZIP Archive
              </a>

              <h4>Extracted Dossier Contents:</h4>
              <ul className="doc-list">
                {decryptedResult.extractedFiles.map((f, idx) => (
                  <li key={idx}>
                    <span>{f.path}</span>
                    <a href={f.blobUrl} download={f.path.split("/").pop()} className="btn-small">
                      Download File
                    </a>
                  </li>
                ))}
              </ul>

              {decryptedResult.extractedFiles
                .filter((f) => f.textContent)
                .map((jsonFile, idx) => (
                  <div key={idx} className="json-preview">
                    <h4>{jsonFile.path}</h4>
                    <pre>{jsonFile.textContent}</pre>
                  </div>
                ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
