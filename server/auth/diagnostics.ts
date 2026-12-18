import { randomUUID } from "node:crypto";

type RequestHeaders = Pick<Headers, "get">;

function hostFromHeader(value: string | null, hasScheme: boolean) {
  if (!value) return null;
  try {
    return new URL(hasScheme ? value : `https://${value}`).host;
  } catch {
    return "invalid";
  }
}

function clerkKeyMode(kind: "publishable" | "secret") {
  const key = process.env[kind === "publishable"
    ? "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY"
    : "CLERK_SECRET_KEY"];
  if (!key) return "missing";
  const prefix = kind === "publishable" ? "pk_" : "sk_";
  if (key.startsWith(`${prefix}live_`)) return "live";
  if (key.startsWith(`${prefix}test_`)) return "test";
  return "other";
}

function hasCookie(headers: RequestHeaders, expectedName: string) {
  const cookies = headers.get("cookie") ?? "";
  return cookies.split(";").some((cookie) => {
    const separator = cookie.indexOf("=");
    const name = cookie.slice(0, separator < 0 ? undefined : separator).trim();
    return name === expectedName;
  });
}

export function logUnauthenticatedClerkRequest(route: string, headers: RequestHeaders) {
  const requestId = randomUUID();
  console.warn("[auth] Protected request has no Clerk user", {
    requestId,
    route,
    platformRequestId:
      headers.get("x-airo-supervisor-request-id") ??
      headers.get("cf-ray") ??
      headers.get("x-vercel-id") ??
      undefined,
    host: hostFromHeader(headers.get("host"), false),
    originHost: hostFromHeader(headers.get("origin"), true),
    hasCookieHeader: Boolean(headers.get("cookie")),
    hasClerkSessionCookie: hasCookie(headers, "__session"),
    hasClerkClientCookie: hasCookie(headers, "__client"),
    hasAuthorizationHeader: Boolean(headers.get("authorization")),
    clerkPublishableKeyMode: clerkKeyMode("publishable"),
    clerkSecretKeyMode: clerkKeyMode("secret"),
  });
  return requestId;
}
