import React, { useState } from "react";

const ROLE_LABELS = {
  candidate: "Candidate Workspace",
  recruiter: "Recruiter Workspace",
  verification: "Public Verification Audit",
  admin: "Administrator Governance"
};

export default function Navbar({
  account,
  chainId,
  isAdmin,
  selectedRole,
  onSwitchRole,
  onConnectWallet,
  onSwitchNetwork
}) {
  const [logoError, setLogoError] = useState(false);
  const isCorrectNetwork = Number(chainId) === 300;

  return (
    <header className="workspace-navbar">
      <div className="navbar-left">
        <button
          className="btn-switch-role"
          onClick={onSwitchRole}
          title="Return to Role Selection Portal"
        >
          ← Switch Role
        </button>

        <div className="navbar-brand-inline">
          <span className="brand-name">GoStudyPortfolio</span>
          <span className="active-role-pill">
            {ROLE_LABELS[selectedRole] || "Workspace"}
            {selectedRole === "admin" && isAdmin ? " ★" : ""}
          </span>
        </div>
      </div>

      <div className="navbar-right">
        {account && !isCorrectNetwork && (
          <button className="btn btn-warning-sm" onClick={onSwitchNetwork}>
            Switch to zkSync Sepolia (300)
          </button>
        )}

        {account ? (
          <div className="wallet-chip connected">
            <span className={isCorrectNetwork ? "status-dot active" : "status-dot error"} />
            <span>
              {account.slice(0, 6)}...{account.slice(-4)}
            </span>
          </div>
        ) : (
          <button className="btn btn-accent-sm" onClick={onConnectWallet}>
            Connect MetaMask
          </button>
        )}

        {/* Institutional UMP - ENIAD Logo Slot */}
        <div className="ump-logo-slot compact" title="Université Mohammed Premier - ENIAD Berkane">
          {!logoError ? (
            <img
              src="C:\\Users\\saidl\\Documents\\Coding\\BLOCKCHAIN PR\\GoStudyPortfolio\\frontend\\src\\ump-logo.png"
              alt="UMP - ENIAD Logo"
              className="ump-logo-img"
              onError={() => setLogoError(true)}
            />
          ) : (
            <div className="ump-crest-fallback">
              <span className="crest-univ">UMP</span>
              <span className="crest-school">ENIAD</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}