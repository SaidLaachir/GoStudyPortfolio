import JSZip from "jszip";
import { keccak256 } from "ethers";

const FOLDER_CATEGORIES = [
  "01_Personal_Documents",
  "02_Academic_Documents",
  "03_Internships",
  "04_Motivation",
  "05_Projects"
];

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex) {
  const clean = hex.trim().replace(/^0x/i, "");
  if (clean.length !== 64) {
    throw new Error("Invalid AES-256 key length. Expected 64 hexadecimal characters.");
  }
  const bytes = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    bytes[i] = parseInt(clean.substr(i * 2, 2), 16);
  }
  return bytes;
}

/**
 * Computes the Keccak-256 (0x...) hash of a Uint8Array or ArrayBuffer.
 */
export function computeKeccak256(data) {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  return keccak256(bytes);
}

/**
 * Packages candidate-portfolio.json and categorized files into Candidate_Dossier/,
 * compresses to ZIP, and encrypts using AES-256-GCM ([12B IV][16B Tag][Ciphertext]).
 */
export async function packageAndEncryptDossier(portfolioJson, uploadedFiles = {}) {
  const zip = new JSZip();
  const rootFolder = zip.folder("Candidate_Dossier");

  // Create standardized directory structure
  for (const category of FOLDER_CATEGORIES) {
    rootFolder.folder(category);
  }

  // Write standardized JSON metadata
  rootFolder.file(
    "candidate-portfolio.json",
    JSON.stringify(portfolioJson, null, 2)
  );

  // Support both object map ({ "01_Personal_Documents": [File] }) and iterable arrays
  if (Array.isArray(uploadedFiles)) {
    for (const item of uploadedFiles) {
      const file = item?.file || item;
      const category = item?.category || "01_Personal_Documents";
      if (file && typeof file.arrayBuffer === "function") {
        const buffer = await file.arrayBuffer();
        rootFolder.folder(category).file(file.name, buffer);
      }
    }
  } else if (uploadedFiles && typeof uploadedFiles === "object") {
    for (const [category, fileList] of Object.entries(uploadedFiles)) {
      if (!Array.isArray(fileList)) continue;
      for (const file of fileList) {
        if (file && typeof file.arrayBuffer === "function") {
          const buffer = await file.arrayBuffer();
          rootFolder.folder(category).file(file.name, buffer);
        }
      }
    }
  }

  // Generate ZIP binary
  const zipBytes = await zip.generateAsync({
    type: "uint8array",
    compression: "DEFLATE",
    compressionOptions: { level: 6 }
  });

  // Generate 256-bit AES key and 96-bit IV
  const rawKey = window.crypto.getRandomValues(new Uint8Array(32));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));

  const cryptoKey = await window.crypto.subtle.importKey(
    "raw",
    rawKey,
    { name: "AES-GCM" },
    false,
    ["encrypt"]
  );

  // Web Crypto appends the 16-byte GCM authentication tag at the end of ciphertext
  const encryptedWithTag = new Uint8Array(
    await window.crypto.subtle.encrypt(
      { name: "AES-GCM", iv, tagLength: 128 },
      cryptoKey,
      zipBytes
    )
  );

  const ciphertextLength = encryptedWithTag.length - 16;
  const ciphertext = encryptedWithTag.slice(0, ciphertextLength);
  const authTag = encryptedWithTag.slice(ciphertextLength);

  // Pack into [12B IV][16B AuthTag][Ciphertext] to match Node.js scripts/encrypt.js
  const finalEncryptedBytes = new Uint8Array(12 + 16 + ciphertext.length);
  finalEncryptedBytes.set(iv, 0);
  finalEncryptedBytes.set(authTag, 12);
  finalEncryptedBytes.set(ciphertext, 28);

  const keccak256Hash = computeKeccak256(finalEncryptedBytes);
  const aesKeyHex = bytesToHex(rawKey);

  return {
    encryptedBytes: finalEncryptedBytes,
    aesKeyHex,
    keccak256Hash
  };
}

/**
 * Decrypts a [12B IV][16B AuthTag][Ciphertext] .enc buffer with a 64-char hex AES-256 key
 * and extracts the ZIP contents.
 */
export async function decryptDossierPayload(encryptedBuffer, aesKeyHex) {
  const encryptedBytes =
    encryptedBuffer instanceof Uint8Array
      ? encryptedBuffer
      : new Uint8Array(encryptedBuffer);

  if (encryptedBytes.length <= 28) {
    throw new Error("Encrypted file is corrupted or too short.");
  }

  const rawKey = hexToBytes(aesKeyHex);
  const iv = encryptedBytes.slice(0, 12);
  const authTag = encryptedBytes.slice(12, 28);
  const ciphertext = encryptedBytes.slice(28);

  // Reassemble [Ciphertext || 16B AuthTag] for Web Crypto API
  const webCryptoPayload = new Uint8Array(ciphertext.length + 16);
  webCryptoPayload.set(ciphertext, 0);
  webCryptoPayload.set(authTag, ciphertext.length);

  const cryptoKey = await window.crypto.subtle.importKey(
    "raw",
    rawKey,
    { name: "AES-GCM" },
    false,
    ["decrypt"]
  );

  const decryptedZipBytes = new Uint8Array(
    await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv, tagLength: 128 },
      cryptoKey,
      webCryptoPayload
    )
  );

  const zip = await JSZip.loadAsync(decryptedZipBytes);
  const extractedFiles = [];
  let portfolioJson = null;

  const entries = Object.entries(zip.files);
  for (const [relativePath, zipEntry] of entries) {
    if (zipEntry.dir) continue;
    if (relativePath.endsWith("candidate-portfolio.json")) {
      const text = await zipEntry.async("string");
      portfolioJson = JSON.parse(text);
    }
    const fileData = await zipEntry.async("uint8array");
    extractedFiles.push({
      path: relativePath,
      name: relativePath.split("/").pop(),
      data: fileData
    });
  }

  return {
    zipBytes: decryptedZipBytes,
    portfolioJson,
    extractedFiles
  };
}