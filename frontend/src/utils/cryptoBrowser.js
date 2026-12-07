import JSZip from "jszip";
import { keccak256 } from "ethers";

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex) {
  const cleanHex = hex.trim().replace(/^0x/, "");
  if (cleanHex.length !== 64) {
    throw new Error("Invalid AES-256 key: expected 64 hexadecimal characters (256 bits).");
  }
  const bytes = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    bytes[i] = parseInt(cleanHex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

/**
 * Packages candidate JSON metadata and uploaded PDF files into a ZIP archive,
 * encrypts it client-side using AES-256-GCM ([12B IV][16B AuthTag][Ciphertext]),
 * and computes the Keccak-256 hash of the resulting encrypted binary.
 */
export async function packageAndEncryptDossier(portfolioData, uploadedFiles) {
  const zip = new JSZip();
  const rootFolder = zip.folder("Candidate_Dossier");

  rootFolder.file("candidate-portfolio.json", JSON.stringify(portfolioData, null, 2));

  for (const item of uploadedFiles) {
    const arrayBuffer = await item.file.arrayBuffer();
    rootFolder.file(`${item.category}/${item.file.name}`, arrayBuffer);
  }

  const zipUint8 = await zip.generateAsync({ type: "uint8array" });

  // Generate 256-bit AES key & 96-bit random IV
  const rawKey = window.crypto.getRandomValues(new Uint8Array(32));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));

  const cryptoKey = await window.crypto.subtle.importKey(
    "raw",
    rawKey,
    { name: "AES-GCM" },
    false,
    ["encrypt"]
  );

  // Web Crypto API appends the 16-byte GCM authentication tag at the end of ciphertext
  const encryptedBuffer = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv, tagLength: 128 },
    cryptoKey,
    zipUint8
  );

  const encryptedWithTag = new Uint8Array(encryptedBuffer);
  const ciphertext = encryptedWithTag.slice(0, encryptedWithTag.length - 16);
  const authTag = encryptedWithTag.slice(encryptedWithTag.length - 16);

  // Match Node.js CLI binary layout: [12-byte IV][16-byte AuthTag][Ciphertext]
  const finalPayload = new Uint8Array(12 + 16 + ciphertext.length);
  finalPayload.set(iv, 0);
  finalPayload.set(authTag, 12);
  finalPayload.set(ciphertext, 28);

  const portfolioHash = keccak256(finalPayload);
  const keyHex = bytesToHex(rawKey);

  return {
    encryptedBytes: finalPayload,
    keyHex,
    portfolioHash,
    ivHex: bytesToHex(iv)
  };
}

/**
 * Computes Keccak-256 over a Uint8Array or ArrayBuffer.
 */
export function computeKeccak256(bufferOrUint8) {
  const bytes = bufferOrUint8 instanceof Uint8Array
    ? bufferOrUint8
    : new Uint8Array(bufferOrUint8);
  return keccak256(bytes);
}

/**
 * Decrypts a candidate-dossier.enc binary using the recruiter's AES-256-GCM key
 * and extracts the list of files inside the decrypted ZIP archive.
 */
export async function decryptDossierPayload(encryptedBytes, keyHex) {
  const payload = encryptedBytes instanceof Uint8Array
    ? encryptedBytes
    : new Uint8Array(encryptedBytes);

  if (payload.length < 28) {
    throw new Error("Encrypted payload is invalid or corrupted.");
  }

  const rawKey = hexToBytes(keyHex);
  const iv = payload.slice(0, 12);
  const authTag = payload.slice(12, 28);
  const ciphertext = payload.slice(28);

  // Reconstruct Web Crypto expected buffer: [Ciphertext][16-byte AuthTag]
  const combinedForWebCrypto = new Uint8Array(ciphertext.length + 16);
  combinedForWebCrypto.set(ciphertext, 0);
  combinedForWebCrypto.set(authTag, ciphertext.length);

  const cryptoKey = await window.crypto.subtle.importKey(
    "raw",
    rawKey,
    { name: "AES-GCM" },
    false,
    ["decrypt"]
  );

  const decryptedZipBuffer = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv, tagLength: 128 },
    cryptoKey,
    combinedForWebCrypto
  );

  const zip = await JSZip.loadAsync(decryptedZipBuffer);
  const extractedFiles = [];

  for (const [relativePath, zipEntry] of Object.entries(zip.files)) {
    if (!zipEntry.dir) {
      const blob = await zipEntry.async("blob");
      const textContent = relativePath.endsWith(".json")
        ? await zipEntry.async("string")
        : null;
      extractedFiles.push({
        path: relativePath,
        blobUrl: URL.createObjectURL(blob),
        textContent
      });
    }
  }

  return {
    zipBlobUrl: URL.createObjectURL(new Blob([decryptedZipBuffer], { type: "application/zip" })),
    extractedFiles
  };
}
