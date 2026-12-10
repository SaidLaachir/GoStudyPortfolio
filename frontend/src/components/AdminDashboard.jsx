import React, { useState, useEffect, useCallback } from "react";

const EVENT_LABELS = {
  PortfolioCreated: {
    badge: "Portfolio Registered",
    color: "#1f6e43",
    bg: "#eaf6ef",
    describe: (args) =>
      `Candidate ${shortAddr(args.candidate)} anchored dossier v${Number(args.version)} (CID: ${String(args.ipfsCID).slice(0, 14)}...)`
  },
  PortfolioUpdated: {
    badge: "Portfolio Updated",
    color: "#1b5e8a",
    bg: "#eaf3fa",
    describe: (args) =>
      `Candidate ${shortAddr(args.candidate)} published version v${Number(args.version)}`
  },
  RecruiterAuthorized: {
    badge: "Recruiter Authorized",
    color: "#2e120a",
    bg: "#f5ebe7",
    describe: (args) =>
      `Candidate ${shortAddr(args.candidate)} granted access to Recruiter ${shortAddr(args.recruiter)}`
  },
  RecruiterRevoked: {
    badge: "Recruiter Revoked",
    color: "#a12622",
    bg: "#fbeaea",
    describe: (args) =>
      `Candidate ${shortAddr(args.candidate)} revoked access for Recruiter ${shortAddr(args.recruiter)}`
  },
  PortfolioVerified: {
    badge: "Partner Audit",
    color: "#6b4226",
    bg: "#f8f1eb",
    describe: (args) =>
      `Verifier ${shortAddr(args.verifier)} audited ${shortAddr(args.candidate)} — Result: ${args.isValid ? "AUTHENTIC" : "MISMATCH"}`
  },
  ContractPaused: {
    badge: "Emergency Pause",
    color: "#a12622",
    bg: "#fbeaea",
    describe: (args) => `Administrator ${shortAddr(args.admin)} paused the smart contract`
  },
  ContractUnpaused: {
    badge: "Contract Resumed",
    color: "#1f6e43",
    bg: "#eaf6ef",
    describe: (args) => `Administrator ${shortAddr(args.admin)} unpaused the smart contract`
  },
  AdminRoleGranted: {
    badge: "Admin Granted",
    color: "#2e120a",
    bg: "#f5ebe7",
    describe: (args) =>
      `Owner ${shortAddr(args.grantedBy)} granted Admin role to ${shortAddr(args.account)}`
  },
  AdminRoleRevoked: {
    badge: "Admin Revoked",
    color: "#a12622",
    bg: "#fbeaea",
    describe: (args) =>
      `Owner ${shortAddr(args.revokedBy)} revoked Admin role from ${shortAddr(args.account)}`
  }
};

function shortAddr(addr) {
  if (!addr || typeof addr !== "string") return "Unknown";
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export default function AdminDashboard({ contract, account }) {
  const [ownerAddr, setOwnerAddr] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [operatorInput, setOperatorInput] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [auditLogs, setAuditLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [eventFilter, setEventFilter] = useState("ALL");

  const loadContractState = useCallback(async () => {
    if (!contract) return;
    try {
      const [owner, pausedStatus] = await Promise.all([
        contract.owner(),
        contract.paused()
      ]);
      setOwnerAddr(owner);
      setIsPaused(pausedStatus);

      if (account) {
        const adminFlag = await contract.admins(account);
        setIsAdmin(Boolean(adminFlag) || owner.toLowerCase() === account.toLowerCase());
      } else {
        setIsAdmin(false);
      }
    } catch (err) {
      console.error("Failed to load admin state:", err);
    }
  }, [contract, account]);

  const fetchOnChainAuditLogs = useCallback(async () => {
    if (!contract) return;
    try {
      setLogsLoading(true);
      const eventNames = Object.keys(EVENT_LABELS);
      const results = await Promise.all(
        eventNames.map(async (name) => {
          try {
            const filter = contract.filters[name]();
            const events = await contract.queryFilter(filter, 0, "latest");
            return events.map((ev) => ({
              id: `${ev.transactionHash}-${ev.index}`,
              eventName: name,
              blockNumber: ev.blockNumber,
              txHash: ev.transactionHash,
              args: ev.args,
              timestamp: ev.args?.timestamp ? Number(ev.args.timestamp) : null
            }));
          } catch (_) {
            return [];
          }
        })
      );

      const merged = results
        .flat()
        .sort((a, b) => b.blockNumber - a.blockNumber);

      setAuditLogs(merged);
    } catch (err) {
      console.error("Error querying contract events:", err);
    } finally {
      setLogsLoading(false);
    }
  }, [contract]);

  useEffect(() => {
    loadContractState();
    fetchOnChainAuditLogs();
  }, [loadContractState, fetchOnChainAuditLogs]);

  const isOwner =
    Boolean(account) &&
    Boolean(ownerAddr) &&
    account.toLowerCase() === ownerAddr.toLowerCase();

  const handleTogglePause = async () => {
    if (!contract || !isAdmin) return;
    try {
      setLoading(true);
      setStatusMessage(isPaused ? "Unpausing smart contract..." : "Pausing smart contract...");
      const tx = isPaused ? await contract.unpauseContract() : await contract.pauseContract();
      await tx.wait();
      await loadContractState();
      await fetchOnChainAuditLogs();
      setStatusMessage(
        isPaused ? "Contract unpaused and operational." : "Emergency pause activated."
      );
    } catch (err) {
      setStatusMessage(`Admin action failed: ${err.reason || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleGrantAdmin = async () => {
    if (!contract || !isOwner || !operatorInput.trim()) return;
    try {
      setLoading(true);
      setStatusMessage("Granting administrator privileges...");
      const tx = await contract.grantAdminRole(operatorInput.trim());
      await tx.wait();
      setOperatorInput("");
      await fetchOnChainAuditLogs();
      setStatusMessage("Administrator role granted successfully.");
    } catch (err) {
      setStatusMessage(`Grant failed: ${err.reason || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleRevokeAdmin = async () => {
    if (!contract || !isOwner || !operatorInput.trim()) return;
    try {
      setLoading(true);
      setStatusMessage("Revoking administrator privileges...");
      const tx = await contract.revokeAdminRole(operatorInput.trim());
      await tx.wait();
      setOperatorInput("");
      await fetchOnChainAuditLogs();
      setStatusMessage("Administrator role revoked successfully.");
    } catch (err) {
      setStatusMessage(`Revoke failed: ${err.reason || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs =
    eventFilter === "ALL"
      ? auditLogs
      : auditLogs.filter((log) => log.eventName === eventFilter);

  return (
    <div className="dashboard-container">
      <h2>Blockchain Administrator Dashboard — Contract Governance &amp; Audit</h2>

      {statusMessage && <div className="status-banner">{statusMessage}</div>}

      <div className="grid-2">
        <section className="card">
          <h3>Smart Contract Security &amp; Status</h3>
          <p>
            <strong>Contract Owner:</strong> <code>{ownerAddr || "Loading..."}</code>
          </p>
          <p>
            <strong>Your Wallet Admin Privileges:</strong>{" "}
            <span style={{ fontWeight: 700, color: isAdmin ? "#1f6e43" : "#7a5c53" }}>
              {isOwner
                ? "Contract Owner & Root Administrator"
                : isAdmin
                  ? "Delegated Technical Administrator"
                  : "Standard User (Read-Only)"}
            </span>
          </p>
          <p>
            <strong>Operational State:</strong>{" "}
            <span style={{ fontWeight: 700, color: isPaused ? "#a12622" : "#1f6e43" }}>
              {isPaused ? "PAUSED (Emergency Lock)" : "ACTIVE"}
            </span>
          </p>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleTogglePause}
            disabled={loading || !isAdmin}
          >
            {isPaused ? "Unpause Smart Contract" : "Pause Smart Contract (Emergency)"}
          </button>
        </section>

        <section className="card">
          <h3>Manage Technical Administrator Roles (Owner Only)</h3>
          <label>Operator Wallet Address</label>
          <input
            type="text"
            placeholder="0xOperatorAddress..."
            value={operatorInput}
            onChange={(e) => setOperatorInput(e.target.value)}
            disabled={!isOwner}
          />
          <div className="btn-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleGrantAdmin}
              disabled={loading || !isOwner}
            >
              Grant Admin Role
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={handleRevokeAdmin}
              disabled={loading || !isOwner}
            >
              Revoke Admin Role
            </button>
          </div>
        </section>
      </div>

      {/* On-Chain Network Interaction & Audit Log (Admin-Only Console) */}
      <section className="card" style={{ marginTop: "1.25rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.75rem",
            marginBottom: "1rem"
          }}
        >
          <div>
            <h3 style={{ margin: 0 }}>
              University Network Activity &amp; Immutable Audit Log
            </h3>
            <p style={{ margin: "0.25rem 0 0", fontSize: "0.85rem", color: "#6b5750" }}>
              Privacy-preserving on-chain telemetry from zkSync Era Sepolia (zero personal data exposed).
            </p>
          </div>

          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <select
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              disabled={!isAdmin}
              style={{ padding: "0.45rem 0.7rem", borderRadius: "6px" }}
            >
              <option value="ALL">All Network Events ({auditLogs.length})</option>
              <option value="PortfolioCreated">Portfolio Created</option>
              <option value="PortfolioUpdated">Portfolio Updated</option>
              <option value="RecruiterAuthorized">Recruiter Authorized</option>
              <option value="RecruiterRevoked">Recruiter Revoked</option>
              <option value="PortfolioVerified">Partner Verifications</option>
              <option value="ContractPaused">Contract Pauses</option>
            </select>

            <button
              type="button"
              className="btn-small"
              onClick={fetchOnChainAuditLogs}
              disabled={logsLoading || !isAdmin}
            >
              {logsLoading ? "Syncing..." : "Refresh Logs"}
            </button>
          </div>
        </div>

        {!isAdmin ? (
          <div
            style={{
              background: "#faf7f5",
              border: "1px solid #e2d5cf",
              borderRadius: "8px",
              padding: "1.25rem",
              color: "#5c4943",
              fontSize: "0.92rem"
            }}
          >
            <strong>Restricted Governance View:</strong> Switch MetaMask to the Contract Owner
            account (<code>{ownerAddr ? shortAddr(ownerAddr) : "0x..."}</code>) or an authorized
            technical administrator wallet to inspect university network interaction logs.
          </div>
        ) : filteredLogs.length === 0 ? (
          <p style={{ color: "#6b5750", fontSize: "0.92rem" }}>
            {logsLoading
              ? "Querying zkSync Era Sepolia event logs..."
              : "No matching on-chain events recorded yet."}
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "0.88rem"
              }}
            >
              <thead>
                <tr
                  style={{
                    background: "#faf7f5",
                    borderBottom: "2px solid #e2d5cf",
                    textAlign: "left",
                    color: "#2e120a"
                  }}
                >
                  <th style={{ padding: "0.65rem" }}>Event Type</th>
                  <th style={{ padding: "0.65rem" }}>Interaction Summary</th>
                  <th style={{ padding: "0.65rem" }}>Timestamp</th>
                  <th style={{ padding: "0.65rem" }}>Block / Tx</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => {
                  const meta = EVENT_LABELS[log.eventName];
                  return (
                    <tr
                      key={log.id}
                      style={{ borderBottom: "1px solid #eee4df" }}
                    >
                      <td style={{ padding: "0.65rem", whiteSpace: "nowrap" }}>
                        <span
                          style={{
                            background: meta.bg,
                            color: meta.color,
                            fontWeight: 700,
                            fontSize: "0.75rem",
                            padding: "0.2rem 0.55rem",
                            borderRadius: "999px"
                          }}
                        >
                          {meta.badge}
                        </span>
                      </td>
                      <td style={{ padding: "0.65rem", color: "#2e120a" }}>
                        {meta.describe(log.args)}
                      </td>
                      <td style={{ padding: "0.65rem", whiteSpace: "nowrap", color: "#5c4943" }}>
                        {log.timestamp
                          ? new Date(log.timestamp * 1000).toLocaleString()
                          : `Block #${log.blockNumber}`}
                      </td>
                      <td style={{ padding: "0.65rem", whiteSpace: "nowrap" }}>
                        <a
                          href={`https://sepolia.explorer.zksync.io/tx/${log.txHash}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: "#a65b44", fontWeight: 600, textDecoration: "none" }}
                        >
                          {shortAddr(log.txHash)} ↗
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}