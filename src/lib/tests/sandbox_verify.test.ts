import {
  jest,
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
} from "@jest/globals";
import { createHash, randomUUID } from "node:crypto";
import { SandboxTokenVerifier } from "../sandbox/verify.js";
import { LangSmithSandboxTokenVerificationError } from "../sandbox/errors.js";

const API_URL = "https://api.example.com/api/v1";
const JWKS_URL = "https://api.example.com/.well-known/jwks.json";
const SANDBOX_JWKS_URL = "https://api.example.com/api/v2/sandboxes/jwks.json";
const APP_URL = "https://app.example.com";
const SERVICE_HOST =
  "0190aaaa-0000-7000-8000-000000000001--8080.svc.example.com";
const CALLBACK_URL = "https://integrator.example.com/sandbox-callback";
const KID = "test-kid";
const CALLBACK_KID = "callback-kid";
const RSA_KID = "rsa-kid";

const b64url = (data: string | Uint8Array) =>
  Buffer.from(data).toString("base64url");

async function newKey(): Promise<CryptoKeyPair> {
  return (await crypto.subtle.generateKey({ name: "Ed25519" }, true, [
    "sign",
    "verify",
  ])) as CryptoKeyPair;
}

async function jwk(pair: CryptoKeyPair, kid: string) {
  return {
    ...(await crypto.subtle.exportKey("jwk", pair.publicKey)),
    kid,
    alg: "EdDSA",
    use: "sig",
  };
}

async function sign(
  pair: CryptoKeyPair,
  claims: Record<string, unknown>,
  header: Record<string, unknown> = { alg: "EdDSA", kid: KID },
): Promise<string> {
  const input = `${b64url(JSON.stringify(header))}.${b64url(
    JSON.stringify(claims),
  )}`;
  const sig = await crypto.subtle.sign(
    { name: "Ed25519" },
    pair.privateKey,
    new TextEncoder().encode(input),
  );
  return `${input}.${b64url(new Uint8Array(sig))}`;
}

async function newRsaKey(): Promise<CryptoKeyPair> {
  return (await crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["sign", "verify"],
  )) as CryptoKeyPair;
}

async function rsaJwk(pair: CryptoKeyPair, kid: string) {
  return {
    ...(await crypto.subtle.exportKey("jwk", pair.publicKey)),
    kid,
    alg: "RS256",
    use: "sig",
  };
}

async function signRs256(
  pair: CryptoKeyPair,
  claims: Record<string, unknown>,
  kid: string = RSA_KID,
): Promise<string> {
  const header = { alg: "RS256", kid };
  const input = `${b64url(JSON.stringify(header))}.${b64url(
    JSON.stringify(claims),
  )}`;
  const sig = await crypto.subtle.sign(
    { name: "RSASSA-PKCS1-v1_5" },
    pair.privateKey,
    new TextEncoder().encode(input),
  );
  return `${input}.${b64url(new Uint8Array(sig))}`;
}

interface AlgCase {
  alg: string;
  generate: RsaHashedKeyGenParams | EcKeyGenParams | { name: string };
  sign: AlgorithmIdentifier | RsaPssParams | EcdsaParams;
  // The `alg` the JWKS publishes; omitted to exercise derivation from the key type.
  published?: string;
}

const RSA_GEN = {
  modulusLength: 2048,
  publicExponent: new Uint8Array([1, 0, 1]),
};

const ALG_CASES: AlgCase[] = [
  {
    alg: "RS256",
    generate: { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256", ...RSA_GEN },
    sign: { name: "RSASSA-PKCS1-v1_5" },
  },
  {
    alg: "RS512",
    generate: { name: "RSASSA-PKCS1-v1_5", hash: "SHA-512", ...RSA_GEN },
    sign: { name: "RSASSA-PKCS1-v1_5" },
    published: "RS512",
  },
  {
    alg: "PS256",
    generate: { name: "RSA-PSS", hash: "SHA-256", ...RSA_GEN },
    sign: { name: "RSA-PSS", saltLength: 32 },
    published: "PS256",
  },
  {
    alg: "ES256",
    generate: { name: "ECDSA", namedCurve: "P-256" },
    sign: { name: "ECDSA", hash: "SHA-256" },
    published: "ES256",
  },
  {
    alg: "ES384",
    generate: { name: "ECDSA", namedCurve: "P-384" },
    sign: { name: "ECDSA", hash: "SHA-384" },
  },
  { alg: "EdDSA", generate: { name: "Ed25519" }, sign: { name: "Ed25519" } },
];

async function algKey(c: AlgCase, kid: string) {
  const pair = (await crypto.subtle.generateKey(c.generate, true, [
    "sign",
    "verify",
  ])) as CryptoKeyPair;
  const published = await crypto.subtle.exportKey("jwk", pair.publicKey);
  return {
    pair,
    jwk: { ...published, kid, use: "sig", alg: c.published },
    signToken: async (
      claims: Record<string, unknown>,
      alg = c.alg,
      k = kid,
    ) => {
      const input = `${b64url(JSON.stringify({ alg, kid: k }))}.${b64url(
        JSON.stringify(claims),
      )}`;
      const sig = await crypto.subtle.sign(
        c.sign,
        pair.privateKey,
        new TextEncoder().encode(input),
      );
      return `${input}.${b64url(new Uint8Array(sig))}`;
    },
  };
}

const now = () => Math.floor(Date.now() / 1000);

const userClaims = (overrides: Record<string, unknown> = {}) => ({
  iss: APP_URL,
  sub: "user-123",
  aud: [SERVICE_HOST],
  exp: now() + 600,
  iat: now(),
  email: "ada@example.com",
  name: "Ada",
  ...overrides,
});

const callbackBody = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({
    host: "api.github.com",
    port: 443,
    identity: {
      tenant_id: randomUUID(),
      sandbox_id: randomUUID(),
      organization_id: randomUUID(),
      ls_user_id: randomUUID(),
    },
    ...overrides,
  });

const callbackClaims = (
  body: string,
  overrides: Record<string, unknown> = {},
) => ({
  iss: APP_URL,
  sub: "langsmith-sandbox-callback",
  aud: [CALLBACK_URL],
  iat: now(),
  nbf: now(),
  exp: now() + 300,
  jti: randomUUID(),
  body_sha256: createHash("sha256").update(body).digest("hex"),
  ...overrides,
});

describe("SandboxTokenVerifier", () => {
  // Signs user tokens; listed in the platform JWKS.
  let pair: CryptoKeyPair;
  // Signs callbacks; listed in the sandbox JWKS.
  let callbackPair: CryptoKeyPair;
  let fetchMock: jest.SpiedFunction<typeof fetch>;
  // JSON served by URL; any other URL answers 404.
  let served: Record<string, unknown>;

  const serveKeys = (...keys: unknown[]) => {
    served[JWKS_URL] = { keys };
  };
  const serveCallbackKeys = (...keys: unknown[]) => {
    served[SANDBOX_JWKS_URL] = { keys };
  };
  const fetched = () => fetchMock.mock.calls.map(([url]) => String(url));
  const signCallback = (claims: Record<string, unknown>) =>
    sign(callbackPair, claims, { alg: "EdDSA", kid: CALLBACK_KID });

  beforeEach(async () => {
    pair = await newKey();
    callbackPair = await newKey();
    served = {};
    serveKeys(await jwk(pair, KID));
    serveCallbackKeys(await jwk(callbackPair, CALLBACK_KID));
    fetchMock = jest
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input) => {
        const url = String(input);
        return url in served
          ? Response.json(served[url])
          : new Response(null, { status: 404 });
      });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const verifier = () => new SandboxTokenVerifier({ apiUrl: API_URL });

  describe("verifyUserToken", () => {
    it("returns the user for a valid token", async () => {
      const user = await verifier().verifyUserToken(
        await sign(pair, userClaims()),
        {
          audience: SERVICE_HOST,
          issuer: APP_URL,
        },
      );
      expect(user.subject).toBe("user-123");
      expect(user.email).toBe("ada@example.com");
      expect(user.name).toBe("Ada");
      expect(fetched()).toContain(JWKS_URL);
    });

    it("rejects a token signed with a sandbox callback key", async () => {
      // The platform JWKS lists callback keys too until the server drops them.
      serveKeys(await jwk(pair, KID), await jwk(callbackPair, CALLBACK_KID));
      await expect(
        verifier().verifyUserToken(await signCallback(userClaims()), {
          audience: SERVICE_HOST,
        }),
      ).rejects.toThrow("token is signed with a sandbox callback key");
    });

    it("verifies against the platform JWKS when the sandbox JWKS is missing", async () => {
      delete served[SANDBOX_JWKS_URL];
      const user = await verifier().verifyUserToken(
        await sign(pair, userClaims()),
        { audience: SERVICE_HOST },
      );
      expect(user.subject).toBe("user-123");
    });

    it("fails when the sandbox JWKS cannot be fetched", async () => {
      fetchMock.mockImplementation(async (input) =>
        String(input) === SANDBOX_JWKS_URL
          ? new Response(null, { status: 500 })
          : Response.json(served[JWKS_URL]),
      );
      await expect(
        verifier().verifyUserToken(await sign(pair, userClaims()), {
          audience: SERVICE_HOST,
        }),
      ).rejects.toThrow("HTTP 500");
    });

    it("accepts a service URL as the audience", async () => {
      const user = await verifier().verifyUserToken(
        await sign(pair, userClaims()),
        {
          audience: `https://${SERVICE_HOST}/path`,
        },
      );
      expect(user.subject).toBe("user-123");
    });

    it.each([
      ["wrong audience", { aud: ["other--8080.svc.example.com"] }, {}],
      ["expired", { exp: now() - 120 }, {}],
      ["bad issuer", {}, { issuer: "https://evil.example.com" }],
      ["empty subject", { sub: "" }, {}],
      ["missing subject", { sub: undefined }, {}],
      ["callback subject", { sub: "langsmith-sandbox-callback" }, {}],
      ["future iat", { iat: now() + 600 }, {}],
    ])("rejects %s", async (_name, claims, opts) => {
      const token = await sign(pair, userClaims(claims));
      await expect(
        verifier().verifyUserToken(token, { audience: SERVICE_HOST, ...opts }),
      ).rejects.toThrow(LangSmithSandboxTokenVerificationError);
    });

    it("rejects a token signed by another key", async () => {
      const token = await sign(await newKey(), userClaims());
      await expect(
        verifier().verifyUserToken(token, { audience: SERVICE_HOST }),
      ).rejects.toThrow("invalid signature");
    });

    it("rejects non-EdDSA tokens", async () => {
      const token = await sign(pair, userClaims(), { alg: "HS256", kid: KID });
      await expect(
        verifier().verifyUserToken(token, { audience: SERVICE_HOST }),
      ).rejects.toThrow("algorithm");
    });

    it("accepts RS256 under an RSA key", async () => {
      const rsa = await newRsaKey();
      serveKeys(await jwk(pair, KID), await rsaJwk(rsa, RSA_KID));
      const user = await verifier().verifyUserToken(
        await signRs256(rsa, userClaims()),
        { audience: SERVICE_HOST },
      );
      expect(user.subject).toBe("user-123");
    });

    it("rejects an algorithm that does not match the key type", async () => {
      const rsa = await newRsaKey();
      serveKeys(await jwk(pair, KID), await rsaJwk(rsa, RSA_KID));
      const eddsaUnderRsaKid = await sign(pair, userClaims(), {
        alg: "EdDSA",
        kid: RSA_KID,
      });
      const rs256UnderEdKid = await signRs256(rsa, userClaims(), KID);
      for (const token of [eddsaUnderRsaKid, rs256UnderEdKid]) {
        await expect(
          verifier().verifyUserToken(token, { audience: SERVICE_HOST }),
        ).rejects.toThrow("algorithm");
      }
    });

    it.each(ALG_CASES)(
      "accepts $alg under a key that selects it",
      async (c) => {
        const k = await algKey(c, "alg-kid");
        serveKeys(k.jwk);
        const user = await verifier().verifyUserToken(
          await k.signToken(userClaims()),
          { audience: SERVICE_HOST },
        );
        expect(user.subject).toBe("user-123");
      },
    );

    it("rejects an algorithm the key does not select", async () => {
      const [rs256, rs512, , es256] = ALG_CASES;
      const rsa = await algKey(rs256, RSA_KID);
      const pinned = await algKey(rs512, "pinned");
      const ec = await algKey(es256, "ec");
      serveKeys(rsa.jwk, pinned.jwk, ec.jwk);
      const tokens = [
        // ES256 header under an RSA kid.
        await ec.signToken(userClaims(), "ES256", RSA_KID),
        // RS256 header under a key published with alg RS512.
        await pinned.signToken(userClaims(), "RS256"),
      ];
      for (const token of tokens) {
        await expect(
          verifier().verifyUserToken(token, { audience: SERVICE_HOST }),
        ).rejects.toThrow("algorithm");
      }
    });

    it("rejects a tampered payload", async () => {
      const [h, , s] = (await sign(pair, userClaims())).split(".");
      const forged = `${h}.${b64url(
        JSON.stringify(userClaims({ sub: "admin" })),
      )}.${s}`;
      await expect(
        verifier().verifyUserToken(forged, { audience: SERVICE_HOST }),
      ).rejects.toThrow("invalid signature");
    });

    it("caches each JWKS", async () => {
      const v = verifier();
      for (let i = 0; i < 3; i++) {
        await v.verifyUserToken(await sign(pair, userClaims()), {
          audience: SERVICE_HOST,
        });
      }
      expect(fetched().sort()).toEqual([JWKS_URL, SANDBOX_JWKS_URL]);
    });

    it("refetches for a rotated key", async () => {
      const v = verifier();
      await v.verifyUserToken(await sign(pair, userClaims()), {
        audience: SERVICE_HOST,
      });
      const rotated = await newKey();
      serveKeys(await jwk(pair, KID), await jwk(rotated, "new"));
      jest.spyOn(Date, "now").mockReturnValue(Date.now() + 60_000);
      const user = await v.verifyUserToken(
        await sign(rotated, userClaims(), { alg: "EdDSA", kid: "new" }),
        { audience: SERVICE_HOST },
      );
      expect(user.subject).toBe("user-123");
    });

    it("rejects an unknown kid without refetching inside the throttle window", async () => {
      const v = verifier();
      await v.verifyUserToken(await sign(pair, userClaims()), {
        audience: SERVICE_HOST,
      });
      const fetches = fetchMock.mock.calls.length;
      const token = await sign(pair, userClaims(), {
        alg: "EdDSA",
        kid: "nope",
      });
      await expect(
        v.verifyUserToken(token, { audience: SERVICE_HOST }),
      ).rejects.toThrow("unknown signing key");
      expect(fetchMock).toHaveBeenCalledTimes(fetches);
    });
  });

  describe("JWKS URL", () => {
    it.each([
      "http://localhost:1984/.well-known/jwks.json",
      "http://127.0.0.1:1984/.well-known/jwks.json",
      "http://[::1]:1984/.well-known/jwks.json",
    ])("allows http loopback %s", (jwksUrl) => {
      expect(() => new SandboxTokenVerifier({ jwksUrl })).not.toThrow();
    });

    it.each([
      [{ jwksUrl: "http://langsmith.internal/.well-known/jwks.json" }],
      [{ apiUrl: "http://langsmith.internal/api/v1" }],
      [{ jwksUrl: "http://127.example.com/.well-known/jwks.json" }],
      [{ jwksUrl: "ftp://langsmith.internal/jwks.json" }],
      [
        {
          apiUrl: API_URL,
          callbackJwksUrl: "http://langsmith.internal/callback-jwks.json",
        },
      ],
    ])("rejects insecure %j", (config) => {
      expect(() => new SandboxTokenVerifier(config)).toThrow("https");
    });

    it.each([
      [{ jwksUrl: "http://langsmith.internal/.well-known/jwks.json" }],
      [
        {
          apiUrl: API_URL,
          callbackJwksUrl: "http://langsmith.internal/callback-jwks.json",
        },
      ],
    ])("allows plain http with allowInsecureJwks %j", (config) => {
      expect(
        () => new SandboxTokenVerifier({ ...config, allowInsecureJwks: true }),
      ).not.toThrow();
    });

    it.each([
      [
        "apiUrl ending in /api/v1",
        { apiUrl: "https://ls.example.com/api/v1" },
        "https://ls.example.com/api/v2/sandboxes/jwks.json",
      ],
      [
        "apiUrl with a path prefix",
        { apiUrl: "https://ls.example.com/langsmith/api/" },
        "https://ls.example.com/langsmith/api/v2/sandboxes/jwks.json",
      ],
      [
        "a /.well-known/jwks.json jwksUrl",
        { jwksUrl: "https://ls.example.com/.well-known/jwks.json" },
        "https://ls.example.com/api/v2/sandboxes/jwks.json",
      ],
      [
        "apiUrl over a custom jwksUrl",
        {
          apiUrl: "https://ls.example.com/api/v1",
          jwksUrl: "https://keys.example.com/jwks",
        },
        "https://ls.example.com/api/v2/sandboxes/jwks.json",
      ],
      [
        "callbackJwksUrl",
        {
          apiUrl: API_URL,
          callbackJwksUrl: "https://keys.example.com/callback-jwks",
        },
        "https://keys.example.com/callback-jwks",
      ],
    ])(
      "reads callback keys from %s",
      async (_name, config, callbackJwksUrl) => {
        served[callbackJwksUrl] = {
          keys: [await jwk(callbackPair, CALLBACK_KID)],
        };
        const body = callbackBody();
        await new SandboxTokenVerifier(config).verifyCallback({
          body,
          signature: await signCallback(callbackClaims(body)),
        });
        expect(fetched()).toEqual([callbackJwksUrl]);
      },
    );

    it("uses a custom-path jwksUrl for callbacks too", async () => {
      const jwksUrl = "https://keys.example.com/jwks";
      served[jwksUrl] = {
        keys: [await jwk(pair, KID), await jwk(callbackPair, CALLBACK_KID)],
      };
      const v = new SandboxTokenVerifier({ jwksUrl });
      const body = callbackBody();
      await v.verifyCallback({
        body,
        signature: await signCallback(callbackClaims(body)),
      });
      // With no callback JWKS, no key is refused for user tokens.
      const user = await v.verifyUserToken(await sign(pair, userClaims()), {
        audience: SERVICE_HOST,
      });
      expect(user.subject).toBe("user-123");
      expect(fetched()).toEqual([jwksUrl]);
    });
  });

  describe("verifyCommandExit", () => {
    const exitBody = () =>
      JSON.stringify({
        event: "command.exited",
        identity: { tenant_id: "t-1", sandbox_id: "sb-1" },
        sandbox_name: "my-box",
        command_id: "cmd-1",
        status: "SUCCEEDED",
        exit_code: 0,
        finished_at: "2026-12-27T16:00:00Z",
        stdout_size_bytes: 25,
        stderr_size_bytes: 2,
        metadata: { task_id: "task-1" },
      });

    it("verifies a valid command-exit webhook", async () => {
      const body = exitBody();
      const signature = await signCallback(
        callbackClaims(body, { sub: "langsmith-sandbox-command-exit" }),
      );
      const ev = await verifier().verifyCommandExit({
        body,
        signature,
        aud: CALLBACK_URL,
        issuer: APP_URL,
      });
      expect(ev.event).toBe("command.exited");
      expect(ev.sandbox_name).toBe("my-box");
      expect(ev.command_id).toBe("cmd-1");
      expect(ev.status).toBe("SUCCEEDED");
      expect(ev.exit_code).toBe(0);
      expect(ev.metadata).toEqual({ task_id: "task-1" });
    });

    it("rejects a proxy callback subject", async () => {
      const body = exitBody();
      const signature = await signCallback(callbackClaims(body));
      await expect(
        verifier().verifyCommandExit({ body, signature, aud: CALLBACK_URL }),
      ).rejects.toThrow("not a command-exit signature");
    });

    it("rejects a wrong audience", async () => {
      const body = exitBody();
      const signature = await signCallback(
        callbackClaims(body, { sub: "langsmith-sandbox-command-exit" }),
      );
      await expect(
        verifier().verifyCommandExit({
          body,
          signature,
          aud: "https://other.example.com/hook",
        }),
      ).rejects.toThrow("audience");
    });
  });

  describe("JWKS fetch", () => {
    it("shares one fetch across concurrent misses", async () => {
      const v = verifier();
      const token = await sign(pair, userClaims());
      const users = await Promise.all(
        Array.from({ length: 8 }, () =>
          v.verifyUserToken(token, { audience: SERVICE_HOST }),
        ),
      );
      expect(users.every((u) => u.subject === "user-123")).toBe(true);
      expect(fetched().sort()).toEqual([JWKS_URL, SANDBOX_JWKS_URL]);
    });

    it.each([
      ["null", null],
      ["keys object", { keys: {} }],
      ["array", []],
    ])("rejects a malformed JWKS (%s)", async (_name, body) => {
      served[JWKS_URL] = body;
      await expect(
        verifier().verifyUserToken(await sign(pair, userClaims()), {
          audience: SERVICE_HOST,
        }),
      ).rejects.toThrow(LangSmithSandboxTokenVerificationError);
    });

    it("skips non-object JWKS entries", async () => {
      serveKeys(null, 1, await jwk(pair, KID));
      const user = await verifier().verifyUserToken(
        await sign(pair, userClaims()),
        { audience: SERVICE_HOST },
      );
      expect(user.subject).toBe("user-123");
    });
  });

  describe("verifyCallback", () => {
    it("returns the payload for a valid callback", async () => {
      const body = callbackBody();
      const cb = await verifier().verifyCallback({
        body,
        signature: await signCallback(callbackClaims(body)),
        aud: CALLBACK_URL,
        issuer: APP_URL,
      });
      expect(cb.host).toBe("api.github.com");
      expect(cb.port).toBe(443);
      expect(cb.identity.sandbox_id).toBe(JSON.parse(body).identity.sandbox_id);
      expect(fetched()).toEqual([SANDBOX_JWKS_URL]);
    });

    it("rejects a key listed only in the platform JWKS", async () => {
      const body = callbackBody();
      await expect(
        verifier().verifyCallback({
          body,
          signature: await sign(pair, callbackClaims(body)),
        }),
      ).rejects.toThrow("unknown signing key");
    });

    // Older LangSmith versions answer 401: the path falls into their
    // authenticated sandbox routes.
    it.each([401, 403])(
      "falls back to the platform JWKS when the sandbox JWKS answers %d",
      async (status) => {
        delete served[SANDBOX_JWKS_URL];
        serveKeys(await jwk(pair, KID), await jwk(callbackPair, CALLBACK_KID));
        fetchMock.mockImplementation(async (input) => {
          const url = String(input);
          if (url === SANDBOX_JWKS_URL) return new Response(null, { status });
          return url in served
            ? Response.json(served[url])
            : new Response(null, { status: 404 });
        });
        const body = callbackBody();
        const cb = await verifier().verifyCallback({
          body,
          signature: await signCallback(callbackClaims(body)),
        });
        expect(cb.port).toBe(443);
        expect(fetched()).toEqual([SANDBOX_JWKS_URL, JWKS_URL]);
      },
    );

    it("falls back to the platform JWKS when the sandbox JWKS is missing", async () => {
      delete served[SANDBOX_JWKS_URL];
      serveKeys(await jwk(pair, KID), await jwk(callbackPair, CALLBACK_KID));
      const body = callbackBody();
      const cb = await verifier().verifyCallback({
        body,
        signature: await signCallback(callbackClaims(body)),
      });
      expect(cb.port).toBe(443);
      expect(fetched()).toEqual([SANDBOX_JWKS_URL, JWKS_URL]);
    });

    it("rejects an RS256 callback signature", async () => {
      const rsa = await newRsaKey();
      serveCallbackKeys(
        await jwk(callbackPair, CALLBACK_KID),
        await rsaJwk(rsa, RSA_KID),
      );
      const body = callbackBody();
      await expect(
        verifier().verifyCallback({
          body,
          signature: await signRs256(rsa, callbackClaims(body)),
        }),
      ).rejects.toThrow("algorithm");
    });

    it("rejects an ES256 callback signature", async () => {
      const ec = await algKey(ALG_CASES[3], "ec");
      serveCallbackKeys(await jwk(callbackPair, CALLBACK_KID), ec.jwk);
      const body = callbackBody();
      await expect(
        verifier().verifyCallback({
          body,
          signature: await ec.signToken(callbackClaims(body)),
        }),
      ).rejects.toThrow("algorithm");
    });

    it("accepts a byte body", async () => {
      const body = callbackBody();
      const cb = await verifier().verifyCallback({
        body: new TextEncoder().encode(body),
        signature: await signCallback(callbackClaims(body)),
        aud: CALLBACK_URL,
      });
      expect(cb.port).toBe(443);
    });

    it("accepts an aud predicate", async () => {
      const body = callbackBody();
      const signature = await signCallback(callbackClaims(body));
      const cb = await verifier().verifyCallback({
        body,
        signature,
        aud: (a) => a.startsWith("https://integrator.example.com/"),
      });
      expect(cb.port).toBe(443);
      await expect(
        verifier().verifyCallback({
          body,
          signature,
          aud: (a) => a === "https://x/cb",
        }),
      ).rejects.toThrow("audience");
    });

    it("skips the audience check without aud", async () => {
      const body = callbackBody();
      const cb = await verifier().verifyCallback({
        body,
        signature: await signCallback(
          callbackClaims(body, { aud: ["https://other.example.com/cb"] }),
        ),
      });
      expect(cb.port).toBe(443);
    });

    it("rejects a tampered body", async () => {
      const body = callbackBody();
      const signature = await signCallback(callbackClaims(body));
      await expect(
        verifier().verifyCallback({
          body: callbackBody({ host: "evil.example.com" }),
          signature,
          aud: CALLBACK_URL,
        }),
      ).rejects.toThrow("body does not match");
    });

    it.each([
      ["wrong aud", { aud: ["https://other.example.com/cb"] }],
      ["wrong subject", { sub: "user-123" }],
      ["expired", { exp: now() - 120 }],
      ["missing body hash", { body_sha256: undefined }],
    ])("rejects %s", async (_name, claims) => {
      const body = callbackBody();
      await expect(
        verifier().verifyCallback({
          body,
          signature: await signCallback(callbackClaims(body, claims)),
          aud: CALLBACK_URL,
        }),
      ).rejects.toThrow(LangSmithSandboxTokenVerificationError);
    });
  });
});
