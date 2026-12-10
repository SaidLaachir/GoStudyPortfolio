import React, { useState, useEffect, useCallback } from "react";
import { BrowserProvider, Contract } from "ethers";
import "./styles/App.css";
import {
  CONTRACT_ADDRESS,
  CONTRACT_ABI,
  ZKSYNC_SEPOLIA_CONFIG
} from "./config/contractConfig";
import RoleLanding from "./components/RoleLanding";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import CandidateDashboard from "./components/CandidateDashboard";
import RecruiterDashboard from "./components/RecruiterDashboard";
import VerificationDashboard from "./components/VerificationDashboard";
import AdminDashboard from "./components/AdminDashboard";

export default function App() {
  const [account, setAccount] = useState("");
  const [chainId, setChainId] = useState(null);
  const [contract, setContract] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);

  const initWeb3 = useCallback(async (promptUser = true) => {
    if (!window.ethereum) {
      if (promptUser) {
        alert("MetaMask is not installed. Please install MetaMask to use GoStudyPortfolio.");
      }
      return;
    }

    try {
      const provider = new BrowserProvider(window.ethereum);
      const accounts = promptUser
        ? await provider.send("eth_requestAccounts", [])
        : await provider.send("eth_accounts", []);

      const network = await provider.getNetwork();
      setChainId(network.chainId);

      if (!accounts || accounts.length === 0) {
        setAccount("");
        setContract(null);
        setIsAdmin(false);
        return;
      }

      const signer = await provider.getSigner();
      const activeAddr = accounts[0];
      setAccount(activeAddr);

      if (CONTRACT_ADDRESS !== "0x0000000000000000000000000000000000000000") {
        const portfolioContract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        setContract(portfolioContract);

        try {
          const [ownerAddr, adminStatus] = await Promise.all([
            portfolioContract.owner(),
            portfolioContract.admins(activeAddr)
          ]);
          setIsAdmin(
            Boolean(adminStatus) || ownerAddr.toLowerCase() === activeAddr.toLowerCase()
          );
        } catch {
          setIsAdmin(false);
        }
      }
    } catch (err) {
      console.error("Wallet connection error:", err);
    }
  }, []);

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
    initWeb3(false);

    if (window.ethereum) {
      const handleAccountsChanged = () => initWeb3(false);
      const handleChainChanged = () => initWeb3(false);

      window.ethereum.on("accountsChanged", handleAccountsChanged);
      window.ethereum.on("chainChanged", handleChainChanged);

      return () => {
        window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
        window.ethereum.removeListener("chainChanged", handleChainChanged);
      };
    }
  }, [initWeb3]);

  return (
    <div className="app-shell">
      {selectedRole && (
        <Navbar
          account={account}
          chainId={chainId}
          isAdmin={isAdmin}
          selectedRole={selectedRole}
          onSwitchRole={() => setSelectedRole(null)}
          onSelectRole={(role) => setSelectedRole(role)}
          onConnectWallet={() => initWeb3(true)}
          onSwitchNetwork={switchToZkSyncSepolia}
        />
      )}

      {CONTRACT_ADDRESS === "0x0000000000000000000000000000000000000000" && (
        <div className="config-warning">
          <strong>Configuration Notice:</strong> Update <code>CONTRACT_ADDRESS</code> in{" "}
          <code>frontend/src/config/contractConfig.js</code> after deploying{" "}
          <code>SecurePortfolio.sol</code> on zkSync Era Sepolia.
        </div>
      )}

      <main className="app-main-stage">
        <div
          key={selectedRole || "landing"}
          className={
            selectedRole ? "main-content page-transition-view" : "page-transition-view"
          }
        >
          {!selectedRole && (
            <RoleLanding
              onSelectRole={(role) => setSelectedRole(role)}
              account={account}
              onConnectWallet={() => initWeb3(true)}
            />
          )}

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
        </div>
      </main>

      <Footer />
    </div>
  );
}