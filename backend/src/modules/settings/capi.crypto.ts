// NUURMART_CAPI_V241
import {
  createCipheriv,
  createDecipheriv,
  randomBytes
} from "node:crypto";

function getKey(): Buffer {
  const value = process.env.META_CAPI_ENCRYPTION_KEY;

  if (!value || !/^[a-f0-9]{64}$/i.test(value)) {
    throw new Error(
      "META_CAPI_ENCRYPTION_KEY is not configured"
    );
  }

  return Buffer.from(value, "hex");
}

export function encryptCapiToken(token: string): string {
  const iv = randomBytes(12);

  const cipher = createCipheriv(
    "aes-256-gcm",
    getKey(),
    iv
  );

  const encrypted = Buffer.concat([
    cipher.update(token, "utf8"),
    cipher.final()
  ]);

  return [
    "v1",
    iv.toString("hex"),
    cipher.getAuthTag().toString("hex"),
    encrypted.toString("hex")
  ].join(":");
}

export function decryptCapiToken(payload: string): string {
  const parts = payload.split(":");

  if (
    parts.length !== 4 ||
    parts[0] !== "v1"
  ) {
    throw new Error("Invalid encrypted CAPI token");
  }

  const iv = parts[1]!;
  const tag = parts[2]!;
  const encrypted = parts[3]!;

  if (
    !/^[a-f0-9]{24}$/i.test(iv) ||
    !/^[a-f0-9]{32}$/i.test(tag) ||
    !/^(?:[a-f0-9]{2})+$/i.test(encrypted)
  ) {
    throw new Error("Malformed encrypted CAPI token");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    getKey(),
    Buffer.from(iv, "hex")
  );

  decipher.setAuthTag(
    Buffer.from(tag, "hex")
  );

  return Buffer.concat([
    decipher.update(
      Buffer.from(encrypted, "hex")
    ),
    decipher.final()
  ]).toString("utf8");
}
