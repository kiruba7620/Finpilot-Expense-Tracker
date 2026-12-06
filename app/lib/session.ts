const COOKIE_NAME = "expense_flow_session";
const ADMIN_COOKIE_NAME = "expense_flow_admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

function getAuthSecret() {
  if (process.env.AUTH_SECRET) {
    return process.env.AUTH_SECRET;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET is not configured");
  }

  return "expense-flow-local-development-secret";
}

function toBase64Url(value: Uint8Array) {
  let binary = "";
  value.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function signPayload(payload: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(getAuthSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return toBase64Url(new Uint8Array(signature));
}

export async function createSessionToken(userId: string) {
  const payload = toBase64Url(
    new TextEncoder().encode(
      JSON.stringify({
        userId,
        expiresAt: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
      }),
    ),
  );
  const signature = await signPayload(payload);
  return `${payload}.${signature}`;
}

export async function createAdminSessionToken() {
  const payload = toBase64Url(
    new TextEncoder().encode(
      JSON.stringify({
        admin: true,
        expiresAt: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
      }),
    ),
  );
  const signature = await signPayload(payload);
  return `${payload}.${signature}`;
}

async function verifyPayload(token?: string) {
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payload, signature] = parts;
  const expectedSignature = await signPayload(payload);

  const actualBytes = fromBase64Url(signature);
  const expectedBytes = fromBase64Url(expectedSignature);
  if (
    actualBytes.length !== expectedBytes.length ||
    !actualBytes.every((byte, index) => byte === expectedBytes[index])
  ) {
    return null;
  }

  try {
    const decoded = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as {
      userId?: string;
      admin?: boolean;
      expiresAt?: number;
    };

    if (!decoded.userId || !decoded.expiresAt || decoded.expiresAt < Date.now()) {
      if (!decoded.admin || !decoded.expiresAt || decoded.expiresAt < Date.now()) return null;
    }

    return decoded;
  } catch {
    return null;
  }
}

export async function verifySessionToken(token?: string) {
  const payload = await verifyPayload(token);
  return payload?.userId && !payload.admin ? { userId: payload.userId } : null;
}

export async function verifyAdminSessionToken(token?: string) {
  const payload = await verifyPayload(token);
  return payload?.admin === true ? { admin: true } : null;
}

export { COOKIE_NAME, ADMIN_COOKIE_NAME, SESSION_MAX_AGE_SECONDS };
