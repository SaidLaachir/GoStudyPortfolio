import React, { useState } from "react";
import { packageAndEncryptDossier } from "../utils/cryptoBrowser";
import { uploadEncryptedFileToPinata } from "../utils/pinataService";

const DOCUMENT_CATEGORIES = [
  "01_Personal_Documents",
  "02_Academic_Documents",
  "03_Internships",
  "04_Motivation",
  "05_Projects"
];

export default function CandidateDashboard({ contract, account }) {
  // Profile fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [institution, setInstitution] = useState("ENIAD - Berkane");
  const [program, setProgram] = useState("IngÃ©nierie RÃ©seaux et SÃ©curitÃ© Informatique (IRSI)");
  const [skills, setSkills] = useState("Solidity, zkSync Era, AES-256-GCM, IPFS, React");

  // Documents list
  const [selectedCategory, setSelectedCategory] = useState(DOCUMENT_CATEGORIES[0]);
  const [documents, setDocuments] = useState([]);

  // Encryption & IPFS state
  const [pinataJwt, setPinataJwt] = useState("");
  const [encryptedResult, setEncryptedResult] = useState(null);
  const [ipfsCid, setIpfsCid] = useState("");
  const [portfolioHash, setPortfolioHash] = useState("");

  // Recruiter Access Control state
  const [recruiterAddress, setRecruiterAddress] = useState("");
  const [checkRecruiterAddr, setCheckRecruiterAddr] = useState("");
  const [recruiterStatus, setRecruiterStatus] = useState(null);

  // My On-Chain Portfolio state
  const [myPortfolio, setMyPortfolio] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAddFiles = (e) => {
    const files = Array.from(e.target.files || []);
    const newDocs = files.map((file) => ({
      category: selectedCategory,
      file
    }));
    setDocuments((prev) => [...prev, ...newDocs]);
  };

  const handleRemoveDoc = (index) => {
    setDocuments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleEncryptDossier = async () => {
    try {
      setLoading(true);
      setStatusMessage("Packaging dossier into ZIP and encrypting with AES-256-GCM...");

      const portfolioPayload = {
        schemaVersion: "1.0.0",
        candidate: {
          fullName,
          email,
          institution,
          program,
          walletAddress: account || "Not connected"
        },
        skills: skills.split(",").map((s) => s.trim()).filter(Boolean),
        filesCount: documents.length,
        generatedAt: new Date().toISOString()
      };

      const result = await packageAndEncryptDossier(portfolioPayload, documents);
      setEncryptedResult(result);
      setPortfolioHash(result.portfolioHash);
      setStatusMessage("Encryption complete! Save your AES-256 secret key securely off-chain.");
    } catch (err) {
      setStatusMessage(`Encryption error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadEncryptedFile = () => {
    if (!encryptedResult) return;
    const blob = new Blob([encryptedResult.encryptedBytes], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "candidate-dossier.enc";
    a.click();
  };

  const handleDownloadKeyFile = () => {
    if (!encryptedResult) return;
    const blob = new Blob([encryptedResult.keyHex], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "candidate-key.hex";
    a.click();
  };

  const handleUploadToPinata = async () => {
    if (!encryptedResult) {
      setStatusMessage("Please encrypt your dossier first.");
      return;
    }
    try {
      setLoading(true);
      setStatusMessage("Uploading encrypted archive to IPFS via Pinata...");
      const cid = await uploadEncryptedFileToPinata(encryptedResult.encryptedBytes, pinataJwt);
      setIpfsCid(cid);
      setStatusMessage(`Pinned to IPFS successfully! CID: ${cid}`);
    } catch (err) {
      setStatusMessage(`Pinata error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterOnChain = async () => {
    if (!contract) {
      setStatusMessage("Connect MetaMask first.");
      return;
    }
    if (!ipfsCid.trim() || !portfolioHash.trim()) {
      setStatusMessage("Both IPFS CID and Keccak-256 Portfolio Hash are required.");
      return;
    }
    try {
      setLoading(true);
      setStatusMessage("Submitting createPortfolio transaction to zkSync Era Sepolia...");
      const tx = await contract.createPortfolio(ipfsCid.trim(), portfolioHash.trim());
      await tx.wait();
      setStatusMessage(`Portfolio anchored on-chain! Tx Hash: ${tx.hash}`);
      await fetchMyPortfolio();
    } catch (err) {
      setStatusMessage(`Blockchain error: ${err.reason || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyPortfolio = async () => {
    if (!contract || !account) return;
    try {
      const data = await contract.getPortfolio(account);
      setMyPortfolio({
        ipfsCID: data[0],
        portfolioHash: data[1],
        createdAt: new Date(Number(data[2]) * 1000).toLocaleString(),
        updatedAt: new Date(Number(data[3]) * 1000).toLocaleString(),
        version: Number(data[4])
      });
    } catch {
      setMyPortfolio(null);
    }
  };

  const handleAuthorizeRecruiter = async () => {
    if (!contract || !recruiterAddress) return;
    try {
      setLoading(true);
      setStatusMessage("Authorizing recruiter on zkSync Era Sepolia...");
      const tx = await contract.authorizeRecruiter(recruiterAddress.trim());
      await tx.wait();
      setStatusMessage(`Recruiter ${recruiterAddress} authorized!`);
    } catch (err) {
      setStatusMessage(`Authorization failed: ${err.reason || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleRevokeRecruiter = async () => {
    if (!contract || !recruiterAddress) return;
    try {
      setLoading(true);
      setStatusMessage("Revoking recruiter access on zkSync Era Sepolia...");
      const tx = await contract.revokeRecruiter(recruiterAddress.trim());
      await tx.wait();
      setStatusMessage(`Recruiter ${recruiterAddress} revoked!`);
    } catch (err) {
      setStatusMessage(`Revocation failed: ${err.reason || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckAuthorization = async () => {
    if (!contract || !account || !checkRecruiterAddr) return;
    try {
      const isAuth = await contract.isRecruiterAuthorized(account, checkRecruiterAddr.trim());
      setRecruiterStatus(isAuth);
    } catch (err) {
      setStatusMessage(`Check failed: ${err.message}`);
    }
  };

  return (
    <div className="dashboard-container">
      <h2>Candidate Dashboard â€” Dossier Creation, Encryption & Access Governance</h2>

      {statusMessage && <div className="status-banner">{statusMessage}</div>}

      <div className="grid-2">
        {/* Card 1: Profile & PDF Documents */}
        <section className="card">
          <h3>1. Build Structured Portfolio & Attach PDFs</h3>
          <label>Full Name</label>
          <input
            type="text"
            placeholder="Said Laachir"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />

          <label>Academic / Contact Email</label>
          <input
            type="email"
            placeholder="said.laachir.2004@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <label>Institution</label>
          <input
            type="text"
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
          />

          <label>Engineering Track / Program</label>
          <input
            type="text"
            value={program}
            onChange={(e) => setProgram(e.target.value)}
          />

          <label>Key Skills (comma-separated)</label>
          <input
            type="text"
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
          />

          <div className="file-upload-box">
            <label>Select Dossier Folder Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              {DOCUMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <input type="file" accept=".pdf" multiple onChange={handleAddFiles} />
          </div>

          {documents.length > 0 && (
            <ul className="doc-list">
              {documents.map((doc, idx) => (
                <li key={idx}>
                  <span>
                    <strong>{doc.category}/</strong>
                    {doc.file.name}
                  </span>
                  <button className="btn-small btn-danger" onClick={() => handleRemoveDoc(idx)}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button className="btn btn-primary" onClick={handleEncryptDossier} disabled={loading}>
            Encrypt Dossier (AES-256-GCM)
          </button>

          {encryptedResult && (
            <div className="crypto-output">
              <p>
                <strong>Keccak-256 Hash:</strong> <code>{encryptedResult.portfolioHash}</code>
              </p>
              <p>
                <strong>AES-256 Key (Keep Secret!):</strong>{" "}
                <code className="secret-key">{encryptedResult.keyHex}</code>
              </p>
              <div className="btn-row">
                <button className="btn btn-secondary" onClick={handleDownloadEncryptedFile}>
                  Download candidate-dossier.enc
                </button>
                <button className="btn btn-warning" onClick={handleDownloadKeyFile}>
                  Download candidate-key.hex
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Card 2: IPFS Pinata & zkSync Sepolia Registration */}
        <section className="card">
          <h3>2. Decentralized Storage (IPFS) & Blockchain Anchoring</h3>

          <label>Pinata JWT Token (Optional if uploading manually via Pinata Web)</label>
          <input
            type="password"
            placeholder="Paste Pinata JWT to upload directly from browser..."
            value={pinataJwt}
            onChange={(e) => setPinataJwt(e.target.value)}
          />
          <button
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
            placeholder="bafybeig..."
            value={ipfsCid}
            onChange={(e) => setIpfsCid(e.target.value)}
          />

          <label>Keccak-256 Encrypted File Hash (bytes32)</label>
          <input
            type="text"
            placeholder="0x..."
            value={portfolioHash}
            onChange={(e) => setPortfolioHash(e.target.value)}
          />

          <button className="btn btn-primary" onClick={handleRegisterOnChain} disabled={loading}>
            Register / Update Portfolio on zkSync Sepolia
          </button>

          <button className="btn btn-outline" onClick={fetchMyPortfolio}>
            Load My On-Chain Portfolio
          </button>

          {myPortfolio && (
            <div className="info-box">
              <p><strong>Version:</strong> v{myPortfolio.version}</p>
              <p><strong>CID:</strong> <code>{myPortfolio.ipfsCID}</code></p>
              <p><strong>Hash:</strong> <code>{myPortfolio.portfolioHash}</code></p>
              <p><strong>Last Updated:</strong> {myPortfolio.updatedAt}</p>
            </div>
          )}
        </section>
      </div>

      {/* Card 3: Recruiter Access Governance */}
      <section className="card full-width">
        <h3>3. Recruiter Access Control & Revocation</h3>
        <div className="grid-2">
          <div>
            <label>Recruiter Wallet Address</label>
            <input
              type="text"
              placeholder="0xRecruiterAddress..."
              value={recruiterAddress}
              onChange={(e) => setRecruiterAddress(e.target.value)}
            />
            <div className="btn-row">
              <button className="btn btn-success" onClick={handleAuthorizeRecruiter} disabled={loading}>
                Authorize Recruiter
              </button>
              <button className="btn btn-danger" onClick={handleRevokeRecruiter} disabled={loading}>
                Revoke Recruiter
              </button>
            </div>
          </div>

          <div>
            <label>Verify Recruiter Permission Status</label>
            <input
              type="text"
              placeholder="0xRecruiterAddress..."
              value={checkRecruiterAddr}
              onChange={(e) => setCheckRecruiterAddr(e.target.value)}
            />
            <button className="btn btn-secondary" onClick={handleCheckAuthorization}>
              Check isRecruiterAuthorized()
            </button>
            {recruiterStatus !== null && (
              <p className="status-tag">
                Permission Status:{" "}
                <strong className={recruiterStatus ? "text-green" : "text-red"}>
                  {recruiterStatus ? "AUTHORIZED (true)" : "NOT AUTHORIZED (false)"}
                </strong>
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
