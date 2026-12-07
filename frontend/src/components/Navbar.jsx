import React from "react";

export default function Navbar({
  account,
  chainId,
  isAdmin,
  activeTab,
  setActiveTab,
  onConnectWallet,
  onSwitchNetwork
}) {
  const isCorrectNetwork = Number(chainId) === 300;

  return (
    <header className="navbar">
      <div className="navbar-brand">
        <span className="brand-badge">zkSync Sepolia</span>
        <h1>GoStudyPortfolio</h1>
      </div>

      <nav className="navbar-tabs">
        <button
          className={activeTab === "candidate" ? "tab-btn active" : "tab-btn"}
          onClick={() => setActiveTab("candidate")}
        >
          Candidate Dashboard
        </button>
        <button
          className={activeTab === "recruiter" ? "tab-btn active" : "tab-btn"}
          onClick={() => setActiveTab("recruiter")}
        >
          Recruiter Dashboard
        </button>
        <button
          className={activeTab === "verification" ? "tab-btn active" : "tab-btn"}
          onClick={() => setActiveTab("verification")}
        >
          Verification Dashboard
        </button>
        <button
          className={activeTab === "admin" ? "tab-btn active" : "tab-btn"}
          onClick={() => setActiveTab("admin")}
        >
          Admin Governance {isAdmin ? "â˜…" : ""}
        </button>
      </nav>

      <div className="navbar-wallet">
        {account && !isCorrectNetwork && (
          <button className="btn btn-warning" onClick={onSwitchNetwork}>
            Switch to zkSync Sepolia (300)
          </button>
        )}

        {account ? (
          <div className="wallet-pill">
            <span className={isCorrectNetwork ? "dot green" : "dot red"} />
            <span>
              {account.slice(0, 6)}...{account.slice(-4)}
            </span>
          </div>
        ) : (
          <button className="btn btn-primary" onClick={onConnectWallet}>
            Connect MetaMask
          </button>
        )}
      </div>
    </header>
  );
}
