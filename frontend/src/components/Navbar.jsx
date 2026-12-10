import React, { useState } from "react";
import umpLogo from "../ump-logo.png";

const WORKSPACE_TABS = [
  { id: "candidate", label: "Candidate", code: "01" },
  { id: "recruiter", label: "Recruiter", code: "02" },
  { id: "verification", label: "Public Audit", code: "03" },
  { id: "admin", label: "Governance", code: "04" }
];

export default function Navbar({
  account,
  chainId,
  isAdmin,
  selectedRole,
  onSwitchRole,
  onSelectRole,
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
    <header className="gsp-navbar">
      <div className="gsp-navbar-inner">
        {/* Left: Institutional Crest Plinth + Brand Identity */}
        <div className="gsp-nav-brand-group">
          <button
            type="button"
            className="gsp-crest-plinth"
            onClick={onSwitchRole}
            title="Return to Role Selection Portal"
          >
            {!logoError ? (
              <img
                src={umpLogo}
                alt="Université Mohammed Premier — ENIAD Berkane"
                className="gsp-ump-logo"
                onError={() => setLogoError(true)}
              />
            ) : (
              <div className="gsp-crest-fallback">
                <span className="crest-univ">UMP</span>
                <span className="crest-sep" />
                <span className="crest-school">ENIAD</span>
              </div>
            )}
          </button>

          <div className="gsp-brand-meta">
            <div className="gsp-brand-title-row">
              <span className="gsp-brand-name">GoStudyPortfolio</span>
              <span className="gsp-protocol-tag">ZK-PORTFOLIO</span>
            </div>
            <span className="gsp-brand-subtitle">
              UMP • ENIAD Berkane — Academic Credential Registry
            </span>
          </div>
        </div>

        {/* Center: Integrated Segmented Workspace Switcher */}
        <nav className="gsp-role-switcher" aria-label="Workspace Navigation">
          <button
            type="button"
            className="gsp-hub-btn"
            onClick={onSwitchRole}
            title="Back to Role Selection Portal"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
            <span>Portal</span>
          </button>

          <div className="gsp-switcher-divider" />

          {WORKSPACE_TABS.map((tab) => {
            const isActive = selectedRole === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                className={`gsp-role-tab ${isActive ? "active" : ""}`}
                onClick={() => (onSelectRole ? onSelectRole(tab.id) : onSwitchRole())}
              >
                <span className="tab-index">{tab.code}</span>
                <span>{tab.label}</span>
                {tab.id === "admin" && isAdmin && (
                  <span className="admin-crown" title="Root Administrator">
                    ★
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Dynamic Network & Wallet Telemetry */}
        <div className="gsp-nav-telemetry">
          {account && !isCorrectNetwork && (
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
  );
}