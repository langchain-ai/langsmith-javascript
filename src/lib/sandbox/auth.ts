/**
 * How the sandbox client uses the main LangSmith `Client` it wraps.
 *
 * A sandbox client holds a main client: one passed in, or one it constructs.
 * Requests go out on that client's fetch implementation. Without an API key of
 * its own the sandbox client also takes the endpoint, workspace and
 * credentials from it, so a `langsmith auth login` profile works as it does
 * for the main client.
 */

import { Client } from "../client.js";
import { getOpenAPIBaseUrl } from "../utils/api_url.js";
import { DEFAULT_API_URL, loadProfileClientConfig } from "../utils/profiles.js";

// A request or client that already carries one of these authenticates itself.
const AUTH_HEADER_NAMES = ["authorization", "x-api-key", "x-service-key"];
const WORKSPACE_HEADER = "x-tenant-id";
const SANDBOX_API_SUFFIX = "/v2/sandboxes";

function urlOrigin(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    const protocol =
      parsed.protocol === "wss:"
        ? "https:"
        : parsed.protocol === "ws:"
          ? "http:"
          : parsed.protocol;
    return `${protocol}//${parsed.host.toLowerCase()}`;
  } catch {
    return undefined;
  }
}

function headerNames(
  headers: Headers | Record<string, string> | undefined,
): string[] {
  if (!headers) return [];
  if (typeof Headers !== "undefined" && headers instanceof Headers) {
    const names: string[] = [];
    headers.forEach((value, name) => {
      if (value) names.push(name.toLowerCase());
    });
    return names;
  }
  return Object.entries(headers as Record<string, string>)
    .filter(([, value]) => Boolean(value))
    .map(([name]) => name.toLowerCase());
}

export function hasAuthHeader(
  headers: Headers | Record<string, string> | undefined,
): boolean {
  return headerNames(headers).some((name) => AUTH_HEADER_NAMES.includes(name));
}

/** Sandbox API endpoint of the deployment at `apiUrl`. */
export function sandboxApiEndpoint(apiUrl: string): string {
  return `${getOpenAPIBaseUrl(apiUrl)}/api${SANDBOX_API_SUFFIX}`;
}

/** API root of a sandbox endpoint, without the `/v2/sandboxes` suffix. */
export function apiRoot(sandboxEndpoint: string): string {
  return sandboxEndpoint.endsWith(SANDBOX_API_SUFFIX)
    ? getOpenAPIBaseUrl(sandboxEndpoint.slice(0, -SANDBOX_API_SUFFIX.length))
    : sandboxEndpoint;
}

/**
 * Signs sandbox requests with the wrapped client's credentials.
 *
 * The client's auth and workspace headers are read for every HTTP request and
 * every WebSocket handshake: a profile's OAuth token lives a few minutes, so
 * none is kept. They are only sent to the client's own LangSmith origin and to
 * the data plane URLs that its control plane returned, and never replace auth
 * the caller set.
 */
export class ClientSandboxAuth {
  private origins = new Set<string>();

  constructor(
    private client: Client,
    apiOrigin: string,
  ) {
    this.origins.add(apiOrigin);
  }

  /** Allow a data plane URL that the control plane returned. */
  trustDataplaneUrl(url: string | undefined): void {
    const origin = urlOrigin(url);
    if (origin) this.origins.add(origin);
  }

  /**
   * The client's current auth headers for a request to `url`; the client
   * renews an expiring profile token first. Empty when `url` is not one of the
   * client's origins or `existing` already authenticates the request.
   */
  async headersFor(
    url: string,
    existing?: Headers | Record<string, string>,
    signal?: AbortSignal | null,
  ): Promise<Record<string, string>> {
    const origin = urlOrigin(url);
    if (!origin || !this.origins.has(origin) || hasAuthHeader(existing)) {
      return {};
    }
    const headers = await this.client._sandboxAccess().authHeaders(signal);
    if (headerNames(existing).includes(WORKSPACE_HEADER)) {
      for (const name of Object.keys(headers)) {
        if (name.toLowerCase() === WORKSPACE_HEADER) delete headers[name];
      }
    }
    return headers;
  }
}

function clientAuth(
  client: Client,
  baseUrl: string,
  credentialsUrl: string,
): ClientSandboxAuth | undefined {
  const origin = urlOrigin(credentialsUrl);
  if (!origin || urlOrigin(baseUrl) !== origin) {
    console.warn(
      `Not using the LangSmith client's credentials for sandboxes: they belong to ${credentialsUrl}, which is ` +
        `not the origin of the sandbox endpoint ${baseUrl}. Pass apiKey, or point the endpoint at that deployment.`,
    );
    return undefined;
  }
  return new ClientSandboxAuth(client, origin);
}

/**
 * Resolve a sandbox client's endpoint, the main client it wraps, and whether
 * that client signs requests.
 *
 * `apiKey` is the sandbox client's own key (option, or environment when no
 * client was passed). With one, or with default `headers` that carry auth,
 * requests are signed as before and the main client only carries them.
 * Otherwise the main client signs them, unless the sandbox endpoint is not on
 * the origin its credentials belong to: they are not sent to an endpoint that
 * was pointed elsewhere.
 */
export function resolveClient(options: {
  apiEndpoint: string | undefined;
  apiKey: string | undefined;
  headers: Record<string, string>;
  client: Client | undefined;
  defaultEndpoint: () => string;
}): { baseUrl: string; client: Client; clientAuth?: ClientSandboxAuth } {
  const trim = (url: string) => url.replace(/\/$/, "");
  const ownAuth = Boolean(options.apiKey) || hasAuthHeader(options.headers);
  if (options.client) {
    const { apiUrl } = options.client._sandboxAccess();
    const baseUrl = trim(options.apiEndpoint ?? sandboxApiEndpoint(apiUrl));
    return {
      baseUrl,
      client: options.client,
      clientAuth: ownAuth
        ? undefined
        : clientAuth(options.client, baseUrl, apiUrl),
    };
  }
  if (ownAuth) {
    const baseUrl = trim(options.apiEndpoint ?? options.defaultEndpoint());
    return {
      baseUrl,
      client: new Client({
        apiKey: options.apiKey,
        apiUrl: apiRoot(baseUrl),
      }),
    };
  }

  // No key: the main client resolves the environment and the profile itself.
  const client = new Client();
  const profile = loadProfileClientConfig();
  if (!profile.profileAuth) {
    return {
      baseUrl: trim(options.apiEndpoint ?? options.defaultEndpoint()),
      client,
    };
  }
  // Whatever credentials the client found came from the profile.
  const baseUrl = trim(
    options.apiEndpoint ?? sandboxApiEndpoint(client._sandboxAccess().apiUrl),
  );
  return {
    baseUrl,
    client,
    clientAuth: clientAuth(client, baseUrl, profile.apiUrl || DEFAULT_API_URL),
  };
}
