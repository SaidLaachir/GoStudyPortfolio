import SecurePortfolioABI from "./SecurePortfolioABI.json";

// Replace with your deployed SecurePortfolio.sol address on zkSync Era Sepolia
export const CONTRACT_ADDRESS = "0x0000000000000000000000000000000000000000";

export const ZKSYNC_SEPOLIA_CONFIG = {
  chainIdHex: "0x12c", // 300 in hexadecimal
  chainIdDecimal: 300,
  chainName: "zkSync Era Sepolia Testnet",
  nativeCurrency: {
    name: "Ethereum",
    symbol: "ETH",
    decimals: 18
  },
  rpcUrls: ["https://sepolia.era.zksync.dev"],
  blockExplorerUrls: ["https://sepolia.explorer.zksync.io"]
};

export const CONTRACT_ABI = SecurePortfolioABI;
