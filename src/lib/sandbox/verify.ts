import { getOpenAPIBaseUrl } from "../utils/api_url.js";
import { getLangSmithEnvironmentVariable } from "../utils/env.js";
import { LangSmithSandboxTokenVerificationError } from "./errors.js";

/** Header carrying the signed identity of a LangSmith-login service URL request. */
export const USER_TOKEN_HEADER = "X-Langsmith-User-Token";

/** Header carrying the signature of a proxy callback request. */
export const CALLBACK_SIGNATURE_HEADER = "X-LangSmith-Signature-JWT";

const CALLBACK_SUBJECT = "langsmith-sandbox-callback";
const COMMAND_EXIT_SUBJECT = "langsmith-sandbox-command-exit";
const JWKS_PATH = "/.well-known/jwks.json";
const CALLBACK_JWKS_PATH = "/api/v2/sandboxes/jwks.json";
const JWKS_TTL_MS = 300_000;
// Bounds refetches when a token names a kid the cached set lacks.
const JWKS_MIN_REFRESH_MS = 30_000;
const LEEWAY_SECONDS = 30;

/** The LangSmith user a service URL request was made by. */
export interface SandboxUser {
  subject: string;
  email?: string;
  name?: string;
  expiresAt: Date;
}

/** The sandbox whose outbound request triggered a proxy callback. */
export interface SandboxCallbackIdentity {
  tenant_id: string;
  sandbox_id: string;
  organization_id?: string;
  ls_user_id?: string;
}

/** Snapshot of the outbound request, sent for `full_request` callbacks. */
export interface SandboxCallbackRequest {
  method: string;
  url: string;
  scheme: string;
  host: string;
  path: string;
  query?: string;
  headers: Record<string, string[]>;
  body_base64: string;
  body_truncated: boolean;
}

/** A verified proxy callback payload. */
export interface SandboxCallback {
  host: string;
  port: number;
  identity: SandboxCallbackIdentity;
  request?: SandboxCallbackRequest;
}

/** A verified command-exit webhook payload. */
export interface SandboxCommandExitEvent {
  event: "command.exited";
  identity: SandboxCallbackIdentity;
  sandbox_name?: string;
  command_id: string;
  status: string;
  exit_code?: number;
  reason?: string;
  finished_at: string;
  stdout_size_bytes: number;
  stderr_size_bytes: number;
  metadata?: Record<string, unknown>;
}

export interface SandboxTokenVerifierConfig {
  /**
   * LangSmith API URL. Its origin serves the platform JWKS (user token keys);
   * `/api/v2/sandboxes/jwks.json` under it serves the sandbox
   * callback JWKS. Defaults to LANGSMITH_ENDPOINT.
   */
  apiUrl?: string;
  /**
   * Full platform JWKS URL; overrides `apiUrl` for user tokens. Without
   * `apiUrl` or `callbackJwksUrl`, the callback JWKS is
   * `/api/v2/sandboxes/jwks.json` on the same origin when this URL's
   * path is `/.well-known/jwks.json`; for any other path, callbacks verify
   * against this JWKS.
   */
  jwksUrl?: string;
  /** Full sandbox callback JWKS URL; overrides the URL derived from `apiUrl` or `jwksUrl`. */
  callbackJwksUrl?: string;
  /** Timeout in milliseconds for fetching a JWKS. */
  timeoutMs?: number;
  /**
   * Allow fetching the JWKS over plain HTTP from a non-loopback host. Anyone
   * who can tamper with that traffic can forge tokens this verifier accepts.
   */
  allowInsecureJwks?: boolean;
}

export interface VerifyUserTokenOptions {
  /**
   * The service URL host the request was sent to, such as the request's
   * `Host` header. A full service URL is also accepted.
   */
  audience: string;
  /** If set, the LangSmith app URL the token must be issued by. */
  issuer?: string;
}

export interface VerifyCallbackOptions {
  /** The raw request body, exactly as received. */
  body: string | Uint8Array | ArrayBuffer;
  /** The `X-LangSmith-Signature-JWT` header value. */
  signature: string;
  /**
   * If set, checks the signature's audience, which is the callback URL as
   * configured in the proxy config. A string must match exactly; a predicate
   * is called with each audience and must return true for at least one.
   */
  aud?: AudienceMatcher;
  /** If set, the LangSmith OAuth issuer the signature must be issued by. */
  issuer?: string;
}

type Claims = Record<string, unknown>;

/** An exact audience, or a predicate called with each audience in the token. */
export type AudienceMatcher = string | ((aud: string) => boolean);

interface Jwk {
  kty?: string;
  crv?: string;
  kid?: string;
  alg?: string;
  x?: string;
  y?: string;
  n?: string;
  e?: string;
}

interface VerificationKey {
  alg: string;
  key: CryptoKey;
}

interface AlgorithmSpec {
  kty: string;
  crv?: string;
  importParams: AlgorithmIdentifier | RsaHashedImportParams | EcKeyImportParams;
  verifyParams: AlgorithmIdentifier | RsaPssParams | EcdsaParams;
}

// Every JOSE asymmetric algorithm; the JWKS key picks which one a token may use.
const ALGORITHMS: Record<string, AlgorithmSpec> = {
  EdDSA: {
    kty: "OKP",
    crv: "Ed25519",
    importParams: { name: "Ed25519" },
    verifyParams: { name: "Ed25519" },
  },
};
for (const [bits, curve] of [
  [256, "P-256"],
  [384, "P-384"],
  [512, "P-521"],
] as const) {
  const hash = `SHA-${bits}`;
  ALGORITHMS[`RS${bits}`] = {
    kty: "RSA",
    importParams: { name: "RSASSA-PKCS1-v1_5", hash },
    verifyParams: { name: "RSASSA-PKCS1-v1_5" },
  };
  // JWS RSA-PSS uses a salt as long as the hash.
  ALGORITHMS[`PS${bits}`] = {
    kty: "RSA",
    importParams: { name: "RSA-PSS", hash },
    verifyParams: { name: "RSA-PSS", saltLength: bits / 8 },
  };
  // The JWS ECDSA signature is raw r||s, which Web Crypto verifies directly.
  ALGORITHMS[`ES${bits}`] = {
    kty: "EC",
    crv: curve,
    importParams: { name: "ECDSA", namedCurve: curve },
    verifyParams: { name: "ECDSA", hash },
  };
}

const USER_TOKEN_ALGORITHMS = Object.keys(ALGORITHMS);
const CALLBACK_ALGORITHMS = ["EdDSA"];

/** A JWK's algorithm: its `alg` member if supported, else derived from its key type. */
function jwkAlgorithm(jwk: Jwk): string | undefined {
  if (jwk.alg !== undefined) {
    return USER_TOKEN_ALGORITHMS.includes(jwk.alg) ? jwk.alg : undefined;
  }
  if (jwk.kty === "RSA") return "RS256";
  return USER_TOKEN_ALGORITHMS.find(
    (alg) => ALGORITHMS[alg].kty === jwk.kty && ALGORITHMS[alg].crv === jwk.crv,
  );
}

function fail(message: string): never {
  throw new LangSmithSandboxTokenVerificationError(message);
}

function subtle(): SubtleCrypto {
  const s = globalThis.crypto?.subtle;
  if (!s) fail("Web Crypto is not available in this runtime");
  return s;
}

function base64UrlDecode(value: string): Uint8Array<ArrayBuffer> {
  const b64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function decodeJson(segment: string): Claims {
  const value = JSON.parse(new TextDecoder().decode(base64UrlDecode(segment)));
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("not a JSON object");
  }
  return value as Claims;
}

function isLoopback(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "[::1]" ||
    /^127(\.\d{1,3}){3}$/.test(hostname)
  );
}

function checkJwksUrl(url: string, allowInsecure: boolean): void {
  const { protocol, hostname } = new URL(url);
  if (protocol === "https:" || allowInsecure) return;
  if (protocol === "http:" && isLoopback(hostname)) return;
  throw new Error(
    `JWKS URL must use https, got ${JSON.stringify(url)}; pass ` +
      "allowInsecureJwks: true only if the network path to LangSmith is trusted",
  );
}

function jwksUrlFrom(apiUrl: string): string {
  return new URL(JWKS_PATH, new URL(apiUrl).origin).toString();
}

function callbackJwksUrlFrom(apiUrl: string): string {
  return `${getOpenAPIBaseUrl(apiUrl)}${CALLBACK_JWKS_PATH}`;
}

/**
 * The sandbox callback JWKS URL beside a platform JWKS URL, or undefined when
 * that URL is not the standard `/.well-known/jwks.json`.
 */
function callbackJwksUrlBeside(jwksUrl: string): string | undefined {
  const url = new URL(jwksUrl);
  if (url.pathname !== JWKS_PATH) return undefined;
  return new URL(CALLBACK_JWKS_PATH, url.origin).toString();
}

function serviceHost(audience: string): string {
  return audience.includes("://") ? new URL(audience).host : audience;
}

function toBytes(
  body: string | Uint8Array | ArrayBuffer,
): Uint8Array<ArrayBuffer> {
  if (typeof body === "string") return new TextEncoder().encode(body);
  if (body instanceof ArrayBuffer) return new Uint8Array(body);
  return new Uint8Array(body);
}

function hex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Statuses meaning a LangSmith does not serve a JWKS. Versions without the
// sandbox callback JWKS answer 401: the path falls into their authenticated
// sandbox routes.
const NOT_SERVED_STATUSES = new Set([401, 403, 404]);

/**
 * GET a JWKS document; undefined if `notServedOk` and the server does not
 * serve it.
 */
async function fetchJwks(
  url: string,
  timeoutMs: number,
  notServedOk: boolean,
): Promise<unknown> {
  try {
    const resp = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (notServedOk && NOT_SERVED_STATUSES.has(resp.status)) return undefined;
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return await resp.json();
  } catch (e) {
    fail(`failed to fetch JWKS from ${url}: ${(e as Error).message}`);
  }
}

async function importJwks(
  body: unknown,
): Promise<Map<string, VerificationKey>> {
  const entries = (body as { keys?: unknown } | null)?.keys;
  if (!Array.isArray(entries)) {
    fail("invalid JWKS: expected an object with a keys array");
  }
  const keys = new Map<string, VerificationKey>();
  const webCrypto = subtle();
  for (const jwk of entries as (Jwk | null)[]) {
    if (typeof jwk !== "object" || jwk === null || !jwk.kid) continue;
    const alg = jwkAlgorithm(jwk);
    if (!alg) continue;
    const { kty, crv, importParams } = ALGORITHMS[alg];
    if (jwk.kty !== kty || jwk.crv !== crv) continue;
    try {
      // Import with the key's own algorithm: Web Crypto fixes the RSA hash here.
      const key = await webCrypto.importKey(
        "jwk",
        {
          kty: jwk.kty,
          crv: jwk.crv,
          x: jwk.x,
          y: jwk.y,
          n: jwk.n,
          e: jwk.e,
        },
        importParams,
        false,
        ["verify"],
      );
      keys.set(jwk.kid, { alg, key });
    } catch {
      continue;
    }
  }
  return keys;
}

interface KeySet {
  keys: Map<string, VerificationKey>;
  /** Read from the fallback URL because the cache's own URL is not served. */
  fallback: boolean;
  fetchedAt: number;
}

/**
 * The keys one JWKS URL serves. Refetched when older than JWKS_TTL_MS, or for
 * a kid the cached set lacks at most once per JWKS_MIN_REFRESH_MS; concurrent
 * misses share one fetch.
 */
class JwksCache {
  private set: KeySet = { keys: new Map(), fallback: false, fetchedAt: 0 };
  private inflight?: Promise<void>;

  /** `fallbackUrl`, if set, is read instead when `url` is not served. */
  constructor(
    private readonly url: string,
    private readonly timeoutMs: number,
    private readonly fallbackUrl?: string,
  ) {}

  /** The cached key set, refetched first if it is stale or lacks `kid`. */
  async load(kid: string): Promise<KeySet> {
    const age = Date.now() - this.set.fetchedAt;
    const fresh = this.set.keys.has(kid) && age < JWKS_TTL_MS;
    if (!fresh && (this.set.fetchedAt === 0 || age >= JWKS_MIN_REFRESH_MS)) {
      this.inflight ??= this.refresh().finally(() => {
        this.inflight = undefined;
      });
      await this.inflight;
    }
    return this.set;
  }

  async key(kid: string): Promise<VerificationKey> {
    const entry = (await this.load(kid)).keys.get(kid);
    if (!entry) fail(`unknown signing key: ${kid}`);
    return entry;
  }

  private async refresh(): Promise<void> {
    let url = this.url;
    let fallback = false;
    let body = await fetchJwks(
      url,
      this.timeoutMs,
      this.fallbackUrl !== undefined,
    );
    if (body === undefined && this.fallbackUrl !== undefined) {
      url = this.fallbackUrl;
      fallback = true;
      body = await fetchJwks(url, this.timeoutMs, false);
    }
    this.set = {
      keys: await importJwks(body),
      fallback,
      fetchedAt: Date.now(),
    };
  }
}

/**
 * Verifies tokens LangSmith signs for code running in or behind a sandbox.
 *
 * User token keys are fetched from LangSmith's platform JWKS and callback
 * keys from its sandbox callback JWKS; both are cached. A user token signed
 * with a callback key is refused. Requires Web Crypto Ed25519 support
 * (Node.js 20+, Deno, Bun, Cloudflare Workers).
 *
 * @example
 * ```typescript
 * const verifier = new SandboxTokenVerifier();
 *
 * // In an app served from a LangSmith-login service URL:
 * const user = await verifier.verifyUserToken(
 *   req.headers.get(USER_TOKEN_HEADER)!,
 *   { audience: req.headers.get("host")! }
 * );
 *
 * // In a proxy callback endpoint:
 * const callback = await verifier.verifyCallback({
 *   body: await req.text(),
 *   signature: req.headers.get(CALLBACK_SIGNATURE_HEADER)!,
 *   aud: "https://example.com/sandbox-callback",
 * });
 * ```
 */
export class SandboxTokenVerifier {
  private readonly platformKeys: JwksCache;
  // Undefined when there is no callback JWKS (a `jwksUrl` with a custom
  // path): callbacks then verify against the platform JWKS.
  private readonly callbackKeys?: JwksCache;

  constructor(config: SandboxTokenVerifierConfig = {}) {
    const allowInsecure = config.allowInsecureJwks ?? false;
    const timeoutMs = config.timeoutMs ?? 10_000;
    const apiUrl =
      config.apiUrl ??
      getLangSmithEnvironmentVariable("ENDPOINT") ??
      "https://api.smith.langchain.com";
    const jwksUrl = config.jwksUrl ?? jwksUrlFrom(apiUrl);
    const callbackJwksUrl =
      config.callbackJwksUrl ??
      (config.jwksUrl === undefined || config.apiUrl !== undefined
        ? callbackJwksUrlFrom(apiUrl)
        : callbackJwksUrlBeside(config.jwksUrl));
    checkJwksUrl(jwksUrl, allowInsecure);
    this.platformKeys = new JwksCache(jwksUrl, timeoutMs);
    if (callbackJwksUrl !== undefined) {
      checkJwksUrl(callbackJwksUrl, allowInsecure);
      // Servers without a sandbox JWKS list callback keys in the platform JWKS.
      this.callbackKeys = new JwksCache(callbackJwksUrl, timeoutMs, jwksUrl);
    }
  }

  /**
   * Verify the `X-Langsmith-User-Token` header of a service URL request.
   *
   * LangSmith sets this header only for service URLs that use LangSmith login.
   * Code that knows it is running in a sandbox can instead trust the unsigned
   * `X-Langsmith-User-Id` and `X-Langsmith-User-Email` headers, which the
   * sandbox runtime strips from inbound requests and sets itself; verify this
   * token when that is not guaranteed.
   */
  async verifyUserToken(
    token: string,
    options: VerifyUserTokenOptions,
  ): Promise<SandboxUser> {
    const claims = await this.verify(
      token,
      USER_TOKEN_ALGORITHMS,
      (kid) => this.userTokenKey(kid),
      serviceHost(options.audience),
      options.issuer,
    );
    const sub = claims.sub;
    if (
      typeof sub !== "string" ||
      !sub ||
      sub === CALLBACK_SUBJECT ||
      sub === COMMAND_EXIT_SUBJECT
    ) {
      fail("token is not a user token");
    }
    return {
      subject: sub,
      email:
        typeof claims.email === "string" && claims.email
          ? claims.email
          : undefined,
      name:
        typeof claims.name === "string" && claims.name
          ? claims.name
          : undefined,
      expiresAt: new Date((claims.exp as number) * 1000),
    };
  }

  private async verifySignedBody(
    options: VerifyCallbackOptions,
    subject: string,
    wrongSubjectMsg: string,
    bodyLabel: string,
  ): Promise<unknown> {
    const claims = await this.verify(
      options.signature,
      CALLBACK_ALGORITHMS,
      (kid) => (this.callbackKeys ?? this.platformKeys).key(kid),
      options.aud,
      options.issuer,
    );
    if (claims.sub !== subject) fail(wrongSubjectMsg);
    const expected = claims.body_sha256;
    if (typeof expected !== "string") fail("signature has no body hash");
    const raw = toBytes(options.body);
    const digest = hex(await subtle().digest("SHA-256", raw));
    if (!timingSafeEqual(expected, digest))
      fail("body does not match signature");
    try {
      return JSON.parse(new TextDecoder().decode(raw));
    } catch (e) {
      fail(`malformed ${bodyLabel} body: ${(e as Error).message}`);
    }
  }

  /** Verify a proxy callback request and return its parsed payload. */
  async verifyCallback(
    options: VerifyCallbackOptions,
  ): Promise<SandboxCallback> {
    const payload = (await this.verifySignedBody(
      options,
      CALLBACK_SUBJECT,
      "signature is not a callback signature",
      "callback",
    )) as SandboxCallback;
    const id = payload?.identity;
    if (
      typeof payload?.host !== "string" ||
      typeof payload.port !== "number" ||
      typeof id?.tenant_id !== "string" ||
      typeof id.sandbox_id !== "string"
    ) {
      fail("malformed callback body");
    }
    return payload;
  }

  /** Verify a signed command-exit webhook request and return its parsed payload. */
  async verifyCommandExit(
    options: VerifyCallbackOptions & { aud: AudienceMatcher },
  ): Promise<SandboxCommandExitEvent> {
    if (!options.aud) {
      fail("audience is required");
    }
    const payload = (await this.verifySignedBody(
      options,
      COMMAND_EXIT_SUBJECT,
      "signature is not a command-exit signature",
      "command-exit",
    )) as SandboxCommandExitEvent;
    const id = payload?.identity;
    if (
      payload?.event !== "command.exited" ||
      typeof payload.command_id !== "string" ||
      !payload.command_id ||
      typeof payload.status !== "string" ||
      !payload.status ||
      typeof payload.finished_at !== "string" ||
      typeof id?.tenant_id !== "string" ||
      !id.tenant_id ||
      typeof id.sandbox_id !== "string" ||
      !id.sandbox_id
    ) {
      fail("malformed command-exit body");
    }
    return payload;
  }

  /** The platform key for `kid`, refused if `kid` names a sandbox callback key. */
  private async userTokenKey(kid: string): Promise<VerificationKey> {
    // The platform JWKS may also list callback keys. A callback set read from
    // the fallback is the platform JWKS itself, so it identifies none.
    const callback = await this.callbackKeys?.load(kid);
    if (callback && !callback.fallback && callback.keys.has(kid)) {
      fail("token is signed with a sandbox callback key");
    }
    return this.platformKeys.key(kid);
  }

  private async verify(
    token: string,
    algorithms: string[],
    keyFor: (kid: string) => Promise<VerificationKey>,
    audience: AudienceMatcher | undefined,
    issuer: string | undefined,
  ): Promise<Claims> {
    const parts = token ? token.split(".") : [];
    if (parts.length !== 3) fail("malformed token");
    let header: Claims;
    let claims: Claims;
    let signature: Uint8Array<ArrayBuffer>;
    try {
      header = decodeJson(parts[0]);
      claims = decodeJson(parts[1]);
      signature = base64UrlDecode(parts[2]);
    } catch (e) {
      fail(`malformed token: ${(e as Error).message}`);
    }
    if (!algorithms.includes(header.alg as string)) {
      fail(`unexpected signing algorithm: ${JSON.stringify(header.alg)}`);
    }
    if (typeof header.kid !== "string" || !header.kid) fail("token has no kid");

    const { alg, key } = await keyFor(header.kid);
    // The key belongs to one algorithm; the token must claim that one.
    if (header.alg !== alg) {
      fail(`unexpected signing algorithm: ${JSON.stringify(header.alg)}`);
    }
    const signed = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const { verifyParams } = ALGORITHMS[alg];
    if (!(await subtle().verify(verifyParams, key, signature, signed))) {
      fail("invalid signature");
    }

    const now = Date.now() / 1000;
    const { exp, iat, nbf, iss, aud } = claims;
    if (typeof exp !== "number") fail("token has no exp");
    if (now > exp + LEEWAY_SECONDS) fail("token is expired");
    if (typeof iat !== "number") fail("token has no iat");
    if (iat > now + LEEWAY_SECONDS) fail("token is not yet valid");
    if (
      nbf !== undefined &&
      (typeof nbf !== "number" || nbf > now + LEEWAY_SECONDS)
    ) {
      fail("token is not yet valid");
    }
    if (typeof iss !== "string") fail("token has no iss");
    if (issuer !== undefined && iss !== issuer.replace(/\/+$/, "")) {
      fail("token has the wrong issuer");
    }
    const audiences =
      typeof aud === "string" ? [aud] : Array.isArray(aud) ? aud : [];
    const matches =
      typeof audience === "function"
        ? audiences.some((a) => typeof a === "string" && audience(a))
        : audiences.includes(audience);
    if (audience !== undefined && !matches) {
      fail("token has the wrong audience");
    }
    return claims;
  }
}
