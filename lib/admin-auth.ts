import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "lphd_admin_session";
const SESSION_LIFETIME_SECONDS = 60 * 60 * 8;

export function adminConfigurationIsReady() {
  return Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD && process.env.ADMIN_SESSION_SECRET);
}

function signature(payload: string) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not configured.");
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function safeStringEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function createAdminToken() {
  const payload = Buffer.from(`${Date.now()}:${randomBytes(18).toString("hex")}`).toString("base64url");
  return `${payload}.${signature(payload)}`;
}

export function hasAdminSession(request: Request) {
  if (!adminConfigurationIsReady()) return false;
  const cookieHeader = request.headers.get("cookie") ?? "";
  const rawToken = cookieHeader.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${ADMIN_COOKIE}=`))?.slice(ADMIN_COOKIE.length + 1);
  if (!rawToken) return false;
  const [payload, suppliedSignature] = rawToken.split(".");
  if (!payload || !suppliedSignature) return false;
  let expectedSignature: string;
  let decodedPayload: string;
  try {
    expectedSignature = signature(payload);
    decodedPayload = Buffer.from(payload, "base64url").toString("utf8");
  } catch {
    return false;
  }
  if (!safeStringEqual(suppliedSignature, expectedSignature)) return false;
  const timestamp = Number(decodedPayload.split(":", 1)[0]);
  const ageSeconds = (Date.now() - timestamp) / 1000;
  return Number.isFinite(timestamp) && ageSeconds >= 0 && ageSeconds < SESSION_LIFETIME_SECONDS;
}

export function adminCookieHeader(request: Request, token: string, maxAge = SESSION_LIFETIME_SECONDS) {
  const secure = process.env.NODE_ENV === "production" || request.headers.get("x-forwarded-proto")?.split(",")[0].trim() === "https";
  return `${ADMIN_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}
