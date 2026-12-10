import React, { useState } from "react";
import { fetchEncryptedFileFromIPFS } from "../utils/pinataService";
import { computeKeccak256, decryptDossierPayload } from "../utils/cryptoBrowser";

function getMimeType(path = "") {
  const lower = path.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".json")) return "application/json";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  return "application/octet-stream";
}

function downloadBinaryFile(uint8Data, filename, mimeType) {
  // Clone into a standalone Uint8Array so pooled ArrayBuffers never bleed across files
  const safeCopy = new Uint8Array(uint8Data);
  const blob = new Blob([safeCopy], { type: mimeType || getMimeType(filename) });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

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
      const rawResult = await decryptDossierPayload(encryptedBytes, aesKeyHex);

      let parsedProfile = rawResult.portfolioJson || null;
      const documentFiles = [];

      for (const f of rawResult.extractedFiles || []) {
        const cleanName = f.path.split("/").pop();
        if (cleanName.toLowerCase() === "candidate-portfolio.json") {
          if (!parsedProfile && f.data) {
            try {
              parsedProfile = JSON.parse(new TextDecoder().decode(f.data));
            } catch (_) {
              parsedProfile = null;
            }
          }
          continue;
        }

        const parts = f.path.split("/");
        const folderLabel = parts.length >= 2 ? parts[parts.length - 2] : "Documents";

        documentFiles.push({
          path: f.path,
          folder: folderLabel,
          fileName: cleanName,
          data: f.data ? new Uint8Array(f.data) : null
        });
      }

      setDecryptedResult({
        zipBytes: rawResult.zipBytes ? new Uint8Array(rawResult.zipBytes) : null,
        profile: parsedProfile,
        documents: documentFiles
      });
      setStatusMessage("Dossier decrypted successfully!");
    } catch (err) {
      setStatusMessage(`Decryption failed: Invalid AES key or corrupted payload (${err.message})`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-container">
      <h2>Recruiter Dashboard — Authorized Access, Verification &amp; Decryption</h2>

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
              Download from IPFS &amp; Verify Keccak-256 Integrity
            </button>
          </div>
        )}

        {hashValid !== null && (
          <div className={hashValid ? "verify-box valid" : "verify-box invalid"}>
            <p><strong>Recomputed Local Hash:</strong> <code>{localHash}</code></p>
            <p>
              <strong>Integrity Status:</strong>{" "}
              {hashValid ? "VALID — Exact Match (0x...)" : "INVALID — Hash Mismatch"}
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
            <div className="decrypted-panel" style={{ marginTop: "1.25rem" }}>
              {/* Structured Candidate Profile Card */}
              {decryptedResult.profile && (
                <div
                  style={{
                    background: "#faf7f5",
                    border: "1px solid #e2d5cf",
                    borderLeft: "5px solid #2e120a",
                    borderRadius: "10px",
                    padding: "1.25rem",
                    marginBottom: "1.25rem"
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      flexWrap: "wrap",
                      gap: "0.75rem",
                      marginBottom: "0.9rem"
                    }}
                  >
                    <div>
                      <span
                        style={{
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                          color: "#a65b44"
                        }}
                      >
                        Verified Decrypted Candidate Profile
                      </span>
                      <h4 style={{ margin: "0.2rem 0 0", fontSize: "1.25rem", color: "#2e120a" }}>
                        {decryptedResult.profile.fullName || "Candidate"}
                      </h4>
                    </div>
                    {decryptedResult.zipBytes && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() =>
                          downloadBinaryFile(
                            decryptedResult.zipBytes,
                            "candidate-dossier-decrypted.zip",
                            "application/zip"
                          )
                        }
                      >
                        Download Full ZIP Archive
                      </button>
                    )}
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                      gap: "0.75rem",
                      fontSize: "0.92rem",
                      marginBottom: "0.9rem"
                    }}
                  >
                    <div>
                      <strong style={{ color: "#2e120a" }}>Institution:</strong>
                      <div>{decryptedResult.profile.institution || "N/A"}</div>
                    </div>
                    <div>
                      <strong style={{ color: "#2e120a" }}>Speciality / Track:</strong>
                      <div>{decryptedResult.profile.program || "N/A"}</div>
                    </div>
                    <div>
                      <strong style={{ color: "#2e120a" }}>Academic Email:</strong>
                      <div>{decryptedResult.profile.email || "N/A"}</div>
                    </div>
                    <div>
                      <strong style={{ color: "#2e120a" }}>Generated At:</strong>
                      <div>
                        {decryptedResult.profile.generatedAt
                          ? new Date(decryptedResult.profile.generatedAt).toLocaleString()
                          : "N/A"}
                      </div>
                    </div>
                  </div>

                  {Array.isArray(decryptedResult.profile.skills) &&
                    decryptedResult.profile.skills.length > 0 && (
                      <div>
                        <strong style={{ fontSize: "0.88rem", color: "#2e120a" }}>
                          Key Skills:
                        </strong>
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: "0.45rem",
                            marginTop: "0.4rem"
                          }}
                        >
                          {decryptedResult.profile.skills.map((skill, i) => (
                            <span
                              key={i}
                              style={{
                                background: "#2e120a",
                                color: "#ffffff",
                                padding: "0.25rem 0.65rem",
                                borderRadius: "999px",
                                fontSize: "0.8rem",
                                fontWeight: 500
                              }}
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              )}

              {/* Individual Attached Documents */}
              <h4 style={{ color: "#2e120a", marginBottom: "0.6rem" }}>
                Attached Documents ({decryptedResult.documents.length})
              </h4>

              {decryptedResult.documents.length === 0 ? (
                <p style={{ color: "#666", fontSize: "0.9rem" }}>
                  No additional PDF documents were attached to this dossier.
                </p>
              ) : (
                <ul className="doc-list">
                  {decryptedResult.documents.map((doc, idx) => (
                    <li key={`${doc.path}-${idx}`}>
                      <div>
                        <span
                          style={{
                            display: "inline-block",
                            background: "#f1e6e1",
                            color: "#2e120a",
                            fontSize: "0.75rem",
                            fontWeight: 600,
                            padding: "0.15rem 0.5rem",
                            borderRadius: "4px",
                            marginRight: "0.6rem"
                          }}
                        >
                          {doc.folder}
                        </span>
                        <strong>{doc.fileName}</strong>
                      </div>
                      <button
                        type="button"
                        className="btn-small"
                        onClick={() =>
                          downloadBinaryFile(
                            doc.data,
                            doc.fileName,
                            getMimeType(doc.fileName)
                          )
                        }
                      >
                        Download PDF
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}