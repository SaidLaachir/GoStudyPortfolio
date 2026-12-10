import React, { useState } from "react";
import umpLogo from "../ump-logo.png";

const ROLES = [
  {
    id: "candidate",
    code: "01",
    badge: "Student & Alumni",
    title: "Candidate Portal",
    description:
      "Assemble your JSON & PDF academic dossier, encrypt locally with AES-256-GCM, pin to IPFS, and govern recruiter permissions.",
    capabilities: [
      "Client-side AES-256-GCM encryption",
      "Pinata IPFS pinning & CID generation",
      "On-chain recruiter grant & revocation"
    ]
  },
  {
    id: "recruiter",
    code: "02",
    badge: "HR & Enterprises",
    title: "Recruiter Portal",
    description:
      "Access authorized candidate portfolios on zkSync Era Sepolia, validate Keccak-256 integrity, and decrypt verified documents locally.",
    capabilities: [
      "Smart contract permission verification",
      "Zero-gas Keccak-256 tamper check",
      "Local decryption with shared AES key"
    ]
  },
  {
    id: "verification",
    code: "03",
    badge: "Public & Academic Audit",
    title: "Verification Portal",
    description:
      "Independently audit encrypted dossier hashes and portfolio version history against immutable zkSync Layer 2 records.",
    capabilities: [
      "Instant .enc file digest computation",
      "Version & timestamp inspection",
      "Optional on-chain audit event logging"
    ]
  },
  {
    id: "admin",
    code: "04",
    badge: "Technical Governance",
    title: "Blockchain Administrator",
    description:
      "Oversee the SecurePortfolio smart contract lifecycle, manage operator roles, and control emergency circuit-breaker states.",
    capabilities: [
      "Emergency contract pause & unpause",
      "Operator admin role management",
      "Immutable on-chain network audit log"
    ]
  }
];

export default function RoleLanding({
  onSelectRole,
  account,
  chainId,
  isAdmin,
  onConnectWallet,
  onSwitchNetwork
}) {
  const [logoError, setLogoError] = useState(false);
  const [copied, setCopied] = useState(false);
  const isCorrectNetwork = Number(chainId) === 300;

  const handleCopyAddress = () => {
    if (!account) return;
    navigator.clipboard?.writeText(account);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="landing-wrapper">
      {/* Architectural Institutional Header */}
      <header className="gsp-navbar gsp-landing-header">
        <div className="gsp-navbar-inner">
          {/* Left: UMP - ENIAD Crest Plinth + Brand Identity */}
          <div className="gsp-nav-brand-group">
            <div
              className="gsp-crest-plinth gsp-crest-plinth-lg"
              title="Université Mohammed Premier — ENIAD Berkane"
            >
              {!logoError ? (
                <img
                  src={umpLogo}
                  alt="Université Mohammed Premier — ENIAD Berkane"
                  className="gsp-ump-logo gsp-ump-logo-lg"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <div className="gsp-crest-fallback">
                  <span className="crest-univ">UMP</span>
                  <span className="crest-sep" />
                  <span className="crest-school">ENIAD</span>
                </div>
              )}
            </div>

            <div className="gsp-brand-meta">
              <div className="gsp-brand-title-row">
                <span className="gsp-brand-name">GoStudyPortfolio</span>
                <span className="gsp-protocol-tag">ZK-PORTFOLIO v1.0</span>
                {isAdmin && (
                  <span className="gsp-admin-pill" title="Connected as Contract Governance Admin">
                    ★ Governance Operator
                  </span>
                )}
              </div>
              <span className="gsp-brand-subtitle">
                Université Mohammed Premier • ENIAD Berkane — Sovereign Credential Protocol
              </span>
            </div>
          </div>

          {/* Right: Dynamic Network & Wallet Telemetry */}
          <div className="gsp-nav-telemetry">
            {account && !isCorrectNetwork && onSwitchNetwork && (
              <button
                type="button"
                className="gsp-network-alert"
                onClick={onSwitchNetwork}
              >
                <span className="pulse-dot warning" />
                <span>Switch to zkSync (300)</span>
              </button>
            )}

            {account ? (
              <div className="gsp-wallet-capsule">
                <div
                  className={`gsp-chain-badge ${isCorrectNetwork ? "ok" : "wrong"}`}
                  title={
                    isCorrectNetwork
                      ? "Connected to zkSync Era Sepolia Testnet (Chain ID 300)"
                      : `Unsupported Network (Chain ID ${chainId})`
                  }
                >
                  <span className={`pulse-dot ${isCorrectNetwork ? "live" : "warning"}`} />
                  <span>{isCorrectNetwork ? "zkSync Sepolia" : `Chain #${chainId}`}</span>
                </div>

                <button
                  type="button"
                  className="gsp-address-btn"
                  onClick={handleCopyAddress}
                  title="Click to copy wallet address"
                >
                  <span className="wallet-monogram">0x</span>
                  <span className="wallet-hex">
                    {copied
                      ? "Address Copied!"
                      : `${account.slice(2, 6).toUpperCase()}...${account.slice(-4).toUpperCase()}`}
                  </span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="gsp-connect-btn"
                onClick={onConnectWallet}
              >
                <span className="pulse-dot idle" />
                <span>Connect MetaMask</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Expanded Architectural Hero Banner */}
      <section className="landing-hero gsp-hero-banner">
        <div className="gsp-hero-grid-overlay" aria-hidden="true" />
        <div className="hero-inner gsp-hero-inner-wide">
          <div className="gsp-hero-eyebrow-row">
            <span className="hero-pill">
              École Nationale de l&apos;Intelligence Artificielle et du Digital • Filière IRSI
            </span>
          </div>

          <h1 className="hero-slogan">
            Sovereign Academic Credentials.
            <span className="slogan-accent">
              Cryptographically Sealed, Globally Verified.
            </span>
          </h1>

          <p className="hero-subtitle">
            Select an isolated workspace portal below to encrypt academic dossiers locally with{" "}
            <strong>AES-256-GCM</strong>, anchor tamper-proof <strong>Keccak-256</strong>{" "}
            fingerprints on <strong>zkSync Era Sepolia</strong>, and govern recruiter access
            without exposing confidential records.
          </p>

          <div className="gsp-hero-metrics">
            <div className="gsp-metric-chip">
              <span className="metric-label">Client Encryption</span>
              <span className="metric-val">AES-256-GCM</span>
            </div>
            <div className="gsp-metric-chip">
              <span className="metric-label">Decentralized Storage</span>
              <span className="metric-val">IPFS / Pinata CID</span>
            </div>
            <div className="gsp-metric-chip">
              <span className="metric-label">Layer-2 Registry</span>
              <span className="metric-val">zkSync Sepolia (300)</span>
            </div>
          </div>
        </div>
      </section>

      {/* Role Isolation Cards */}
      <main className="role-grid-section gsp-role-grid-wide">
        <div className="role-grid">
          {ROLES.map((role) => (
            <article
              key={role.id}
              className="role-card"
              onClick={() => onSelectRole(role.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && onSelectRole(role.id)}
            >
              <div className="role-card-header">
                <span className="role-badge">
                  {role.code} • {role.badge}
                </span>
                <span className="role-arrow">→</span>
              </div>

              <h3>{role.title}</h3>
              <p className="role-desc">{role.description}</p>

              <ul className="role-features">
                {role.capabilities.map((cap, idx) => (
                  <li key={idx}>{cap}</li>
                ))}
              </ul>

              <button
                type="button"
                className="btn btn-primary role-enter-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectRole(role.id);
                }}
              >
                Enter {role.title}
              </button>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}