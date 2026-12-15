/** A scan token lives for 60 seconds and works once. */
export const TOKEN_TTL_SECONDS = 60;

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

/** The random value inside the QR. Only its hash is stored. */
export function newScanToken(): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function hashScanToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Six digits, typed by staff together with the BEYOND ID. */
export function newShortCode(): string {
  const limit = 4_294_000_000; // largest multiple of 1,000,000 below 2^32, so every code is equally likely
  const buffer = new Uint32Array(1);
  let value = limit;
  while (value >= limit) {
    crypto.getRandomValues(buffer);
    value = buffer[0] ?? limit;
  }
  return String(value % 1_000_000).padStart(6, "0");
}
