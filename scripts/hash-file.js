const fs = require("fs");
const path = require("path");
const { keccak256 } = require("ethers");

const ENC_FILE = path.resolve(__dirname, "candidate-dossier.enc");

function computePortfolioHash() {
  if (!fs.existsSync(ENC_FILE)) {
    console.error("Error: candidate-dossier.enc not found. Run 'node encrypt.js' first.");
    process.exit(1);
  }

  // Read exact encrypted file bytes
  const encryptedFile = fs.readFileSync(ENC_FILE);

  // Calculate Keccak-256 digest
  const portfolioHash = keccak256(encryptedFile);

  console.log("Portfolio hash:");
  console.log(portfolioHash);
}

computePortfolioHash();
