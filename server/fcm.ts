import { createSign } from "node:crypto";

type FirebaseServiceAccount = { project_id: string; private_key: string; client_email: string; token_uri: string };
let cachedAccessToken: { token: string; expiresAt: number } | null = null;

function getServiceAccount(): FirebaseServiceAccount {
  const raw = process.env.FCM_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error("Firebase remote notification configuration is missing.");
  try {
    const parsed = JSON.parse(raw) as Partial<FirebaseServiceAccount>;
    if (!parsed.project_id || !parsed.private_key || !parsed.client_email || !parsed.token_uri) throw new Error("missing service-account fields");
    return parsed as FirebaseServiceAccount;
  } catch {
    throw new Error("Firebase remote notification configuration is invalid.");
  }
}

function toBase64Url(value: string) { return Buffer.from(value).toString("base64url"); }
function signAssertion(serviceAccount: FirebaseServiceAccount) {
  const now = Math.floor(Date.now() / 1000);
  const header = toBase64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = toBase64Url(JSON.stringify({ iss: serviceAccount.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging", aud: serviceAccount.token_uri, iat: now, exp: now + 3600 }));
  const unsignedToken = `${header}.${payload}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsignedToken);
  signer.end();
  return `${unsignedToken}.${signer.sign(serviceAccount.private_key, "base64url")}`;
}

export async function getFcmAccessToken() {
  if (cachedAccessToken && cachedAccessToken.expiresAt > Date.now() + 60_000) return cachedAccessToken.token;
  const serviceAccount = getServiceAccount();
  const body = new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: signAssertion(serviceAccount) });
  const response = await fetch(serviceAccount.token_uri, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body, signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error("Firebase remote notification authentication failed.");
  const result = await response.json() as { access_token?: string; expires_in?: number };
  if (!result.access_token) throw new Error("Firebase remote notification token was not returned.");
  cachedAccessToken = { token: result.access_token, expiresAt: Date.now() + (result.expires_in ?? 3600) * 1000 };
  return cachedAccessToken.token;
}

export async function verifyFcmConfiguration() { const token = await getFcmAccessToken(); return token.length > 20; }

export async function sendFcmNotification(input: { deviceToken: string; title: string; body: string; data: Record<string, string> }) {
  const serviceAccount = getServiceAccount();
  const accessToken = await getFcmAccessToken();
  const response = await fetch(`https://fcm.googleapis.com/v1/projects/${serviceAccount.project_id}/messages:send`, { method: "POST", headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" }, body: JSON.stringify({ message: { token: input.deviceToken, notification: { title: input.title, body: input.body }, data: input.data, android: { priority: "high", notification: { channel_id: "bus-alerts" } } } }), signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error("Firebase remote notification delivery failed.");
  return response.json() as Promise<{ name?: string }>;
}
