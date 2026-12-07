const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const AdmZip = require("adm-zip");

const DOSSIER_DIR = path.resolve(__dirname, "../sample-dossier/Candidate_Dossier");
const ZIP_OUTPUT = path.resolve(__dirname, "candidate-dossier.zip");
const ENC_OUTPUT = path.resolve(__dirname, "candidate-dossier.enc");
const KEY_OUTPUT = path.resolve(__dirname, "candidate-key.hex");

function encryptDossier() {
  if (!fs.existsSync(DOSSIER_DIR)) {
    console.error("Error: Candidate_Dossier directory not found at:", DOSSIER_DIR);
    process.exit(1);
  }

  console.log("1. Compressing Candidate_Dossier into ZIP archive...");
  const zip = new AdmZip();
  zip.addLocalFolder(DOSSIER_DIR, "Candidate_Dossier");
  const zipBuffer = zip.toBuffer();
  fs.writeFileSync(ZIP_OUTPUT, zipBuffer);
  console.log(`   -> Created ${ZIP_OUTPUT} (${zipBuffer.length} bytes)`);

  console.log("2. Generating 256-bit AES key and 96-bit random IV...");
  const key = crypto.randomBytes(32); // 256 bits
  const iv = crypto.randomBytes(12);  // 96 bits (recommended standard for GCM)

  console.log("3. Encrypting archive with AES-256-GCM...");
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encryptedData = Buffer.concat([cipher.update(zipBuffer), cipher.final()]);
  const authTag = cipher.getAuthTag(); // 16 bytes (128 bits)

  // Pack IV (12 bytes) + AuthTag (16 bytes) + Ciphertext into single .enc binary
  const finalPayload = Buffer.concat([iv, authTag, encryptedData]);

  fs.writeFileSync(ENC_OUTPUT, finalPayload);
  fs.writeFileSync(KEY_OUTPUT, key.toString("hex"), "utf8");

  console.log("\nEncryption complete:");
  console.log(`   - Encrypted File : ${ENC_OUTPUT}`);
  console.log(`   - Secret AES Key : ${KEY_OUTPUT}`);
  console.log(`   - IV (hex)       : ${iv.toString("hex")}`);
  console.log(`   - Auth Tag (hex) : ${authTag.toString("hex")}`);
  console.log("\nSECURITY NOTICE: Never upload candidate-key.hex to IPFS or the blockchain.");
}

encryptDossier();
