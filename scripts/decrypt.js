const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const AdmZip = require("adm-zip");

const ENC_FILE = path.resolve(__dirname, "candidate-dossier.enc");
const KEY_FILE = path.resolve(__dirname, "candidate-key.hex");
const DECRYPTED_ZIP = path.resolve(__dirname, "candidate-dossier-decrypted.zip");
const EXTRACT_DIR = path.resolve(__dirname, "decrypted-output");

function decryptDossier() {
  if (!fs.existsSync(ENC_FILE)) {
    console.error("Error: candidate-dossier.enc not found.");
    process.exit(1);
  }
  if (!fs.existsSync(KEY_FILE)) {
    console.error("Error: candidate-key.hex not found.");
    process.exit(1);
  }

  const keyHex = fs.readFileSync(KEY_FILE, "utf8").trim();
  const key = Buffer.from(keyHex, "hex");
  if (key.length !== 32) {
    console.error("Error: Invalid AES-256 key length (expected 32 bytes / 64 hex chars).");
    process.exit(1);
  }

  const payload = fs.readFileSync(ENC_FILE);
  if (payload.length < 28) {
    console.error("Error: Encrypted file is corrupted or too short.");
    process.exit(1);
  }

  // Unpack [12-byte IV][16-byte AuthTag][Ciphertext]
  const iv = payload.subarray(0, 12);
  const authTag = payload.subarray(12, 28);
  const ciphertext = payload.subarray(28);

  try {
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);

    const decryptedZipBuffer = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final()
    ]);

    fs.writeFileSync(DECRYPTED_ZIP, decryptedZipBuffer);
    console.log(`Decryption successful -> ${DECRYPTED_ZIP}`);

    const zip = new AdmZip(DECRYPTED_ZIP);
    zip.extractAllTo(EXTRACT_DIR, true);
    console.log(`Extracted dossier contents to -> ${EXTRACT_DIR}`);
  } catch (err) {
    console.error("Decryption failed: Invalid key or tampered file (Auth Tag mismatch).", err.message);
    process.exit(1);
  }
}

decryptDossier();
