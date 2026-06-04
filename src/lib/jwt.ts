import { decodeBase64 } from "./base64";

export interface DecodedJwt {
  header: unknown;
  payload: unknown;
  signature: string;
}

export function decodeJwt(token: string): DecodedJwt {
  const parts = token.trim().split(".");

  if (parts.length !== 3) {
    throw new Error("JWT 必须由 header.payload.signature 三段组成");
  }

  return {
    header: JSON.parse(decodeBase64Url(parts[0])),
    payload: JSON.parse(decodeBase64Url(parts[1])),
    signature: parts[2],
  };
}

export function stringifyJwtPart(value: unknown): string {
  return JSON.stringify(convertJwtTimes(value), null, 2);
}

function decodeBase64Url(value: string): string {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");

  return decodeBase64(padded);
}

function convertJwtTimes(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }

  const result: Record<string, unknown> = { ...(value as Record<string, unknown>) };

  for (const key of ["exp", "iat", "nbf"]) {
    const raw = result[key];
    if (typeof raw === "number") {
      result[`${key}_readable`] = new Date(raw * 1000).toLocaleString();
    }
  }

  return result;
}
