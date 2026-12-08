import React, { useState, useEffect } from "react";
import { BrowserProvider, Contract } from "ethers";
import {
  CONTRACT_ADDRESS,
  CONTRACT_ABI,
  ZKSYNC_SEPOLIA_CONFIG
} from "./config/contractConfig";
import RoleLanding from "./components/RoleLanding";
import Navbar from "./components/Navbar";
import CandidateDashboard from "./components/CandidateDashboard";
import RecruiterDashboard from "./components/RecruiterDashboard";
import VerificationDashboard from "./components/VerificationDashboard";
import AdminDashboard from "./components/AdminDashboard";

export default function App() {
  const [account, setAccount] = useState("");
  const [chainId, setChainId] = useState(null);
  const [contract, setContract] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null); // null = Role Selection Landing Page

  const initWeb3 = async () => {
    if (!window.ethereum) {
      alert("MetaMask is not installed. Please install MetaMask to use GoStudyPortfolio.");
      return;
    }

    try {
      const provider = new BrowserProvider(window.ethereum);
      const accounts = await provider.send("eth_requestAccounts", []);
      const network = await provider.getNetwork();
      const signer = await provider.getSigner();

      setAccount(accounts[0]);
      setChainId(network.chainId);

      if (CONTRACT_ADDRESS !== "0x0000000000000000000000000000000000000000") {
        const portfolioContract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        setContract(portfolioContract);

        try {
          const adminStatus = await portfolioContract.admins(accounts[0]);
          setIsAdmin(adminStatus);
        } catch {
          setIsAdmin(false);
        }
      }
    } catch (err) {
      console.error("Wallet connection error:", err);
    }
  };

  const switchToZkSyncSepolia = async () => {
    if (!window.ethereum) return;
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: ZKSYNC_SEPOLIA_CONFIG.chainIdHex }]
      });
    } catch (switchError) {
      if (switchError.code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: ZKSYNC_SEPOLIA_CONFIG.chainIdHex,
              chainName: ZKSYNC_SEPOLIA_CONFIG.chainName,
              nativeCurrency: ZKSYNC_SEPOLIA_CONFIG.nativeCurrency,
              rpcUrls: ZKSYNC_SEPOLIA_CONFIG.rpcUrls,
              blockExplorerUrls: ZKSYNC_SEPOLIA_CONFIG.blockExplorerUrls
            }
          ]
        });
      }
    }
  };

  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on("accountsChanged", () => initWeb3());
      window.ethereum.on("chainChanged", () => window.location.reload());
    }
  }, []);

  // Isolated Entry Screen: Role Selection Portal
  if (!selectedRole) {
    return (
      <RoleLanding
        onSelectRole={(role) => setSelectedRole(role)}
        account={account}
        onConnectWallet={initWeb3}
      />
    );
  }

  return (
    <div className="app-shell">
      <Navbar
        account={account}
        chainId={chainId}
        isAdmin={isAdmin}
        selectedRole={selectedRole}
        onSwitchRole={() => setSelectedRole(null)}
        onConnectWallet={initWeb3}
        onSwitchNetwork={switchToZkSyncSepolia}
      />

      {CONTRACT_ADDRESS === "0x0000000000000000000000000000000000000000" && (
        <div className="config-warning">
          <strong>Configuration Notice:</strong> Update <code>CONTRACT_ADDRESS</code> in{" "}
          <code>frontend/src/config/contractConfig.js</code> after deploying{" "}
          <code>SecurePortfolio.sol</code> on zkSync Era Sepolia.
        </div>
      )}

      <main className="main-content">
        {selectedRole === "candidate" && (
          <CandidateDashboard contract={contract} account={account} />
        )}
        {selectedRole === "recruiter" && (
          <RecruiterDashboard contract={contract} account={account} />
        )}
        {selectedRole === "verification" && (
          <VerificationDashboard contract={contract} />
        )}
        {selectedRole === "admin" && (
          <AdminDashboard contract={contract} account={account} />
        )}
      </main>
    </div>
  );
}