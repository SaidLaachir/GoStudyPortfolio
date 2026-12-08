import React, { useState } from "react";

const ROLES = [
  {
    id: "candidate",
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
    badge: "Technical Governance",
    title: "Blockchain Administrator",
    description:
      "Oversee the SecurePortfolio smart contract lifecycle, manage operator roles, and control emergency circuit-breaker states.",
    capabilities: [
      "Emergency contract pause & unpause",
      "Operator admin role management",
      "Contract ownership & health status"
    ]
  }
];

export default function RoleLanding({ onSelectRole, account, onConnectWallet }) {
  const [logoError, setLogoError] = useState(false);

  return (
    <div className="landing-wrapper">
      {/* Top Institutional Bar */}
      <header className="landing-topbar">
        <div className="brand-cluster">
          <div className="app-monogram">GS</div>
          <div>
            <span className="brand-eyebrow">zkSync Era Sepolia • Web3 Credential Protocol</span>
            <h1 className="brand-title">GoStudyPortfolio</h1>
          </div>
        </div>

        <div className="topbar-right">
          {account ? (
            <div className="wallet-chip connected">
              <span className="status-dot active" />
              <span>
                {account.slice(0, 6)}...{account.slice(-4)}
              </span>
            </div>
          ) : (
            <button className="btn btn-outline-light" onClick={onConnectWallet}>
              Connect MetaMask
            </button>
          )}

          {/* Institutional UMP - ENIAD Logo Slot */}
          <div className="ump-logo-slot" title="Université Mohammed Premier - ENIAD Berkane">
            {!logoError ? (
              <img
                src="/ump-logo.png"
                alt="UMP - ENIAD Logo"
                className="ump-logo-img"
                onError={() => setLogoError(true)}
              />
            ) : (
              <div className="ump-crest-fallback">
                <span className="crest-univ">UMP</span>
                <span className="crest-school">ENIAD • IRSI</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section with Exclusive Slogan */}
      <section className="landing-hero">
        <div className="hero-inner">
          <span className="hero-pill">École Nationale de l'Intelligence Artificielle et du Digital</span>
          <h2 className="hero-slogan">
            Sovereign Credentials.{" "}
            <span className="slogan-accent">Cryptographically Sealed, Globally Verified.</span>
          </h2>
          <p className="hero-subtitle">
            Select your workspace role below to launch an isolated Web3 environment powered by
            client-side AES-256-GCM encryption, IPFS decentralized storage, and zkSync Era smart contracts.
          </p>
        </div>
      </section>

      {/* Role Isolation Cards */}
      <main className="role-grid-section">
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
                <span className="role-badge">{role.badge}</span>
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

      <footer className="landing-footer">
        <span>GoStudyPortfolio • Module Technologie Blockchain (Filière IRSI) — UMP ENIAD Berkane</span>
      </footer>
    </div>
  );
}