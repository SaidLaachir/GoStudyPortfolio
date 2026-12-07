const PINATA_UPLOAD_URL = "https://api.pinata.cloud/pinning/pinFileToIPFS";
const DEFAULT_IPFS_GATEWAY = "https://gateway.pinata.cloud/ipfs";

/**
 * Uploads the encrypted candidate-dossier.enc binary to IPFS via Pinata.
 */
export async function uploadEncryptedFileToPinata(encryptedBytes, pinataJwt, fileName = "candidate-dossier.enc") {
  if (!pinataJwt || !pinataJwt.trim()) {
    throw new Error("Pinata JWT API key is required for direct browser upload.");
  }

  const blob = new Blob([encryptedBytes], { type: "application/octet-stream" });
  const formData = new FormData();
  formData.append("file", blob, fileName);

  const metadata = JSON.stringify({
    name: `${fileName}-${Date.now()}`
  });
  formData.append("pinataMetadata", metadata);

  const options = JSON.stringify({
    cidVersion: 1
  });
  formData.append("pinataOptions", options);

  const response = await fetch(PINATA_UPLOAD_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${pinataJwt.trim()}`
    },
    body: formData
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Pinata upload failed (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  return data.IpfsHash;
}

/**
 * Downloads an encrypted file from IPFS by CID.
 */
export async function fetchEncryptedFileFromIPFS(cid, gatewayBase = DEFAULT_IPFS_GATEWAY) {
  const cleanCid = cid.trim();
  const url = `${gatewayBase.replace(/\/$/, "")}/${cleanCid}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch CID from IPFS gateway (${response.status})`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}
