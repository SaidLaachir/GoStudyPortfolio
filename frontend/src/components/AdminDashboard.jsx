import React, { useState, useEffect } from "react";

export default function AdminDashboard({ contract, account }) {
  const [ownerAddress, setOwnerAddress] = useState("");
  const [isPaused, setIsPaused] = useState(false);
  const [isCurrentAdmin, setIsCurrentAdmin] = useState(false);
  const [targetAdmin, setTargetAdmin] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  const loadGovernanceState = async () => {
    if (!contract) return;
    try {
      const owner = await contract.owner();
      const pausedState = await contract.paused();
      setOwnerAddress(owner);
      setIsPaused(pausedState);

      if (account) {
        const adminCheck = await contract.admins(account);
        setIsCurrentAdmin(adminCheck || owner.toLowerCase() === account.toLowerCase());
      }
    } catch (err) {
      setStatusMessage(`Failed to read governance state: ${err.message}`);
    }
  };

  useEffect(() => {
    loadGovernanceState();
  }, [contract, account]);

  const handlePauseToggle = async () => {
    if (!contract) return;
    try {
      setStatusMessage(isPaused ? "Unpausing contract..." : "Pausing contract...");
      const tx = isPaused ? await contract.unpauseContract() : await contract.pauseContract();
      await tx.wait();
      await loadGovernanceState();
      setStatusMessage(`Contract is now ${!isPaused ? "PAUSED" : "ACTIVE"}.`);
    } catch (err) {
      setStatusMessage(`Governance action failed: ${err.reason || err.message}`);
    }
  };

  const handleGrantAdmin = async () => {
    if (!contract || !targetAdmin) return;
    try {
      setStatusMessage("Granting administrator role...");
      const tx = await contract.grantAdminRole(targetAdmin.trim());
      await tx.wait();
      setStatusMessage(`Admin role granted to ${targetAdmin}`);
    } catch (err) {
      setStatusMessage(`Grant admin failed: ${err.reason || err.message}`);
    }
  };

  const handleRevokeAdmin = async () => {
    if (!contract || !targetAdmin) return;
    try {
      setStatusMessage("Revoking administrator role...");
      const tx = await contract.revokeAdminRole(targetAdmin.trim());
      await tx.wait();
      setStatusMessage(`Admin role revoked from ${targetAdmin}`);
    } catch (err) {
      setStatusMessage(`Revoke admin failed: ${err.reason || err.message}`);
    }
  };

  return (
    <div className="dashboard-container">
      <h2>Blockchain Administrator Dashboard â€” Contract Governance</h2>

      {statusMessage && <div className="status-banner">{statusMessage}</div>}

      <section className="card">
        <h3>Smart Contract Security & Status</h3>
        <p><strong>Contract Owner:</strong> <code>{ownerAddress || "Not loaded"}</code></p>
        <p><strong>Your Wallet Admin Privileges:</strong> {isCurrentAdmin ? "Authorized Admin" : "Standard User"}</p>
        <p>
          <strong>Operational State:</strong>{" "}
          <span className={isPaused ? "text-red" : "text-green"}>
            {isPaused ? "PAUSED (Emergency Stop)" : "ACTIVE"}
          </span>
        </p>

        <button className="btn btn-warning" onClick={handlePauseToggle} disabled={!isCurrentAdmin}>
          {isPaused ? "Unpause Smart Contract" : "Pause Smart Contract (Emergency)"}
        </button>
      </section>

      <section className="card">
        <h3>Manage Technical Administrator Roles (Owner Only)</h3>
        <label>Operator Wallet Address</label>
        <input
          type="text"
          placeholder="0xOperatorAddress..."
          value={targetAdmin}
          onChange={(e) => setTargetAdmin(e.target.value)}
        />
        <div className="btn-row">
          <button className="btn btn-primary" onClick={handleGrantAdmin}>
            Grant Admin Role
          </button>
          <button className="btn btn-danger" onClick={handleRevokeAdmin}>
            Revoke Admin Role
          </button>
        </div>
      </section>
    </div>
  );
}
