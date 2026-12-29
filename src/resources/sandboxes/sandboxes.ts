// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../../core/resource';
import * as BoxesAPI from './boxes';
import {
  BoxBatchDeleteParams,
  BoxBatchDeleteResponse,
  BoxCreateParams,
  BoxCreateSnapshotParams,
  BoxDeleteServiceURLParams,
  BoxGenerateDownloadURLParams,
  BoxGenerateServiceURLParams,
  BoxListParams,
  BoxListServiceURLsParams,
  BoxListServiceURLsResponse,
  BoxListServiceURLsResponsesItemsCursorGetPagination,
  BoxUpdateParams,
  Boxes,
} from './boxes';
import * as CommandHistoryAPI from './command-history';
import {
  CommandHistory,
  CommandHistoryQueryParams,
  CommandHistoryQueryResponse,
  CommandHistoryResource,
  CommandHistoryRetrieveOutputParams,
  CommandHistoryRetrieveOutputResponse,
  CommandHistoryRetrieveParams,
} from './command-history';
import * as CommandsAPI from './commands';
import { CommandCreateParams, CommandCreateResponse, Commands } from './commands';
import * as NetworkLogsAPI from './network-logs';
import {
  NetworkActivity,
  NetworkLogQueryParams,
  NetworkLogQueryResponse,
  NetworkLogRetrieveParams,
  NetworkLogs,
} from './network-logs';
import * as RegistriesAPI from './registries';
import {
  Registries,
  RegistryCreateParams,
  RegistryListParams,
  RegistryListResponse,
  RegistryResponse,
  RegistryUpdateParams,
} from './registries';
import * as SnapshotsAPI from './snapshots';
import {
  SnapshotCreateParams,
  SnapshotListParams,
  SnapshotRetrieveByNameResponse,
  Snapshots,
} from './snapshots';
import * as VolumesAPI from './volumes';
import {
  VolumeCloneParams,
  VolumeCreateParams,
  VolumeListParams,
  VolumeResponse,
  VolumeResponsesItemsCursorGetPagination,
  VolumeUpdateParams,
  Volumes,
} from './volumes';
import { APIPromise } from '../../core/api-promise';
import {
  ItemsCursorGetPagination,
  type ItemsCursorGetPaginationParams,
  PagePromise,
} from '../../core/pagination';
import { RequestOptions } from '../../internal/request-options';

export class Sandboxes extends APIResource {
  commands: CommandsAPI.Commands = new CommandsAPI.Commands(this._client);
  commandHistory: CommandHistoryAPI.CommandHistoryResource = new CommandHistoryAPI.CommandHistoryResource(
    this._client,
  );
  networkLogs: NetworkLogsAPI.NetworkLogs = new NetworkLogsAPI.NetworkLogs(this._client);
  boxes: BoxesAPI.Boxes = new BoxesAPI.Boxes(this._client);
  volumes: VolumesAPI.Volumes = new VolumesAPI.Volumes(this._client);
  registries: RegistriesAPI.Registries = new RegistriesAPI.Registries(this._client);
  snapshots: SnapshotsAPI.Snapshots = new SnapshotsAPI.Snapshots(this._client);

  /**
   * Returns priced usage per sandbox or snapshot and UTC hour in the half-open
   * requested interval. LCU uses the recorded compute amount for sandboxes;
   * snapshots have zero LCU. LSU allocates the recorded workspace storage amount
   * proportionally to attributed bytes, including checkpoints on their sandbox and
   * snapshots as separate resources. Resource filters preserve each resource's
   * share. Rate changes do not reprice recorded amounts. An access-filtered page can
   * have no items and a non-null next_cursor; continue until next_cursor is null.
   */
  listUsageCosts(
    query: SandboxListUsageCostsParams,
    options?: RequestOptions,
  ): PagePromise<SandboxListUsageCostsResponsesItemsCursorGetPagination, SandboxListUsageCostsResponse> {
    return this._client.getAPIList(
      '/api/v2/sandboxes/usage/costs',
      ItemsCursorGetPagination<SandboxListUsageCostsResponse>,
      { query, ...options },
    );
  }

  /**
   * Get current sandbox resource usage and quota limits for the workspace
   */
  retrieveUsage(options?: RequestOptions): APIPromise<SandboxRetrieveUsageResponse> {
    return this._client.get('/api/v2/sandboxes/usage', options);
  }
}

export type SandboxListUsageCostsResponsesItemsCursorGetPagination =
  ItemsCursorGetPagination<SandboxListUsageCostsResponse>;

export type SandboxResponsesItemsCursorGetPagination = ItemsCursorGetPagination<SandboxResponse>;

export type SnapshotResponsesItemsCursorGetPagination = ItemsCursorGetPagination<SnapshotResponse>;

export interface DownloadURLResponse {
  token: string;

  download_url: string;

  /**
   * ExpiresAt is null for a link that never expires.
   */
  expires_at?: string | null;
}

export interface ProxyConfig {
  access_control?: ProxyConfig.AccessControl;

  callbacks?: Array<ProxyConfig.Callback>;

  /**
   * Description says what this configuration as a whole lets the sandbox reach,
   * complementing the per-rule descriptions. At most 1024 characters.
   */
  description?: string;

  no_proxy?: Array<string>;

  /**
   * Outbound is the sandbox's outbound handler: an endpoint the proxy asks what to
   * do with HTTP(S) egress that no access list, rule or callback has decided. The
   * handler answers tunnel, forward, inspect, respond or deny; it is never asked
   * about LangSmith or the platform's own hosts.
   */
  outbound?: ProxyConfig.Outbound;

  rules?: Array<ProxyConfig.Rule>;
}

export namespace ProxyConfig {
  export interface AccessControl {
    allow_list?: Array<string>;

    deny_list?: Array<string>;
  }

  export interface Callback {
    ttl_seconds: number;

    url: string;

    /**
     * AttributionHeaders selects required all-egress response headers instead of
     * destination credentials; omit match_hosts and full_request, and return
     * expires_at with the headers.
     */
    attribution_headers?: Array<string>;

    full_request?: boolean;

    match_hosts?: Array<string>;

    request_headers?: Array<Callback.RequestHeader>;
  }

  export namespace Callback {
    export interface RequestHeader {
      name: string;

      type: 'plaintext' | 'opaque' | 'workspace_secret';

      is_set?: boolean;

      value?: string;
    }
  }

  /**
   * Outbound is the sandbox's outbound handler: an endpoint the proxy asks what to
   * do with HTTP(S) egress that no access list, rule or callback has decided. The
   * handler answers tunnel, forward, inspect, respond or deny; it is never asked
   * about LangSmith or the platform's own hosts.
   */
  export interface Outbound {
    /**
     * URL is the handler's endpoint, validated as a callback URL.
     */
    url: string;

    /**
     * InterceptHTTPS lets the handler answer forward, inspect or respond for HTTPS
     * destinations, which terminates TLS for them with the proxy's CA. When false the
     * handler can only tunnel or deny an HTTPS destination.
     */
    intercept_https?: boolean;

    /**
     * RequestHeaders are sent verbatim on every call to URL. Plaintext or opaque;
     * workspace secrets are not allowed.
     */
    request_headers?: Array<Outbound.RequestHeader>;

    /**
     * TimeoutSeconds bounds each call to URL; on timeout the request is refused
     * with 502. Default 10.
     */
    timeout_seconds?: number;

    /**
     * TTLSeconds is how long an answer is cached when it names no ttl_seconds of its
     * own; 0 disables caching. Default 60.
     */
    ttl_seconds?: number;
  }

  export namespace Outbound {
    export interface RequestHeader {
      name: string;

      type: 'plaintext' | 'opaque' | 'workspace_secret';

      is_set?: boolean;

      value?: string;
    }
  }

  export interface Rule {
    name: string;

    aws?: Rule.SandboxesProxyAwsRoleConfig | Rule.SandboxesProxyAwsStaticConfig;

    azure?:
      | Rule.SandboxesProxyAzureWorkloadIdentityConfig
      | Rule.SandboxesProxyAzureAccountKeyConfig
      | Rule.SandboxesProxyAzureSasConfig;

    /**
     * Description says what this rule lets the sandbox reach, so an agent driving the
     * sandbox can be told its capabilities. At most 1024 characters.
     */
    description?: string;

    enabled?: boolean;

    /**
     * EnvVars are plaintext env vars set for every command in the sandbox while this
     * rule is enabled. Use them for tools that refuse to run unless a credential env
     * var is present (e.g. gh needs GH_TOKEN) even though this rule injects the real
     * credential on the wire — set a dummy value here so the command starts. Explicit
     * per-sandbox env_vars win over these, and provider-managed (AWS/GCP) vars win
     * over both.
     */
    env_vars?: { [key: string]: string };

    gcp?: Rule.SandboxesProxyGcpWorkloadIdentityConfig | Rule.SandboxesProxyGcpServiceAccountConfig;

    headers?: Array<Rule.Header>;

    /**
     * MatchHeaders restricts a header injection or rewrite rule to requests carrying
     * every listed header, each written "name: value" with a lowercase name and an
     * exact value. Pair with headers of the same name to swap a placeholder the
     * sandbox sends (e.g. "authorization: Bearer account-b") for a real credential, so
     * one host can serve several accounts. Rules are evaluated in order and the first
     * match wins.
     */
    match_headers?: Array<string>;

    /**
     * MatchHosts lists the hosts a header injection, rewrite, or relay rule covers.
     * AWS and GCP rules match their provider's hosts built in; there MatchHosts
     * optionally narrows them to the listed hosts (e.g. "sts.amazonaws.com",
     * "bigquery.googleapis.com"), and when empty the rule covers every host the
     * provider can authenticate. A host no rule covers is passed through without TLS
     * interception. Azure rules do not accept it. A relay rule may also list IP
     * addresses and CIDR blocks (10.0.0.0/8), which match connections the sandbox
     * makes to an IP address rather than a name.
     */
    match_hosts?: Array<string>;

    /**
     * MatchPaths restricts a header injection or rewrite rule to requests whose path
     * matches one of the patterns, so one host can use a different credential per
     * route. The path excludes the query string. A pattern is an exact path
     * (`/v1/runs`); a prefix, written as the prefix followed by a slash and `*` or
     * `**`, which matches any path starting with that prefix (the prefix `/v1` also
     * matches `/v10`); a suffix, written as `*`, a slash, and then the ending, which
     * matches any path that ends with that text (the ending `runs` also matches
     * `/v1/xruns`); or `*` alone for every path. A wildcard in the middle of a path is
     * not supported. An empty list matches every path. A request whose path is not
     * canonical (a `.` or `..` segment, an empty segment such as `//`, a backslash, or
     * a percent-encoded slash, backslash, or dot) matches no pattern. Rules are
     * evaluated in order and the first match wins. Rejected on aws, gcp, azure, and
     * relay rules.
     */
    match_paths?: Array<string>;

    match_port?: number;

    match_scheme?: 'https';

    /**
     * RelayID is the ID of the LangSmith relay (a connection of kind relay) that
     * carries connections to match_hosts when type is relay. Those connections leave
     * from the relay's connector, and its network and IP, instead of the sandbox host.
     * Access control still applies first, the first enabled matching relay rule wins,
     * and a matched host never falls back to a direct connection.
     */
    relay_id?: string;

    rewrite?: Rule.Rewrite;

    /**
     * Type selects the rule action; attribution adds up to 16 literal plaintext X-
     * metadata headers to every proxy-handled HTTP(S) destination, independently of
     * credential rules. At most one attribution rule is allowed, without matching,
     * provider, relay, rewrite or environment fields.
     */
    type?: string;
  }

  export namespace Rule {
    export interface SandboxesProxyAwsRoleConfig {
      /**
       * IAM role to assume with AssumeRoleWithWebIdentity, using a short-lived OIDC
       * token LangSmith signs for this workspace. The role's trust policy must trust
       * LangSmith's issuer for the token subject. Credentials renew automatically, and
       * access follows the role's effective AWS permissions. Mutually exclusive with
       * static keys, and cannot be changed after creation.
       */
      role_arn: string;

      /**
       * SessionTags are AWS session tags on the role session, for role policies that
       * scope access with `${aws:PrincipalTag/<key>}`. The role's trust policy must
       * allow sts:TagSession. At most 50; keys are 1-128 and values 1-256 letters,
       * numbers, spaces or \_.:=+-@ (keys may also contain /); keys starting with aws:
       * or langsmith: are reserved. Only valid with role_arn, and cannot be changed
       * after creation.
       */
      session_tags?: { [key: string]: string };

      /**
       * SubjectScope picks the token subject the role trusts: "workspace" (the default)
       * or `"tag:<tag value id>"`, which must be one of the sandbox's tag_value_ids.
       * Only valid with role_arn.
       */
      subject_scope?: string;
    }

    export interface SandboxesProxyAwsStaticConfig {
      access_key_id: SandboxesProxyAwsStaticConfig.AccessKeyID;

      secret_access_key: SandboxesProxyAwsStaticConfig.SecretAccessKey;

      /**
       * IAM role to assume with AssumeRoleWithWebIdentity, using a short-lived OIDC
       * token LangSmith signs for this workspace. The role's trust policy must trust
       * LangSmith's issuer for the token subject. Credentials renew automatically, and
       * access follows the role's effective AWS permissions. Mutually exclusive with
       * static keys, and cannot be changed after creation.
       */
      role_arn?: '';
    }

    export namespace SandboxesProxyAwsStaticConfig {
      export interface AccessKeyID {
        type: 'plaintext' | 'opaque' | 'workspace_secret';

        is_set?: boolean;

        value?: string;
      }

      export interface SecretAccessKey {
        type: 'plaintext' | 'opaque' | 'workspace_secret';

        is_set?: boolean;

        value?: string;
      }
    }

    export interface SandboxesProxyAzureWorkloadIdentityConfig {
      /**
       * ClientID is the application (client) ID, a GUID, of the app registration or
       * user-assigned managed identity whose federated identity credential trusts
       * LangSmith's issuer. Required with tenant_id.
       */
      client_id: string;

      /**
       * TenantID is the Entra tenant (directory) ID, a GUID. Setting it selects workload
       * identity: LangSmith signs an OIDC token for this workspace and exchanges it at
       * Entra ID for access tokens of client_id, so no secret is stored. Cannot be
       * changed after creation.
       */
      tenant_id: string;

      /**
       * Resources narrows the Entra resources access tokens are obtained for, from
       * https://storage.azure.com, https://vault.azure.net, https://management.azure.com
       * and https://cognitiveservices.azure.com. Defaults to all of them. Only valid
       * with tenant_id.
       */
      resources?: Array<
        | 'https://storage.azure.com'
        | 'https://vault.azure.net'
        | 'https://management.azure.com'
        | 'https://cognitiveservices.azure.com'
      >;

      /**
       * SubjectScope picks the token subject the federated credential trusts:
       * "workspace" (the default) or `"tag:<tag value id>"`, which must be one of the
       * sandbox's tag_value_ids. Only valid with tenant_id.
       */
      subject_scope?: string;
    }

    export interface SandboxesProxyAzureAccountKeyConfig {
      account_key: SandboxesProxyAzureAccountKeyConfig.AccountKey;

      /**
       * StorageAccount is the storage account static credentials authenticate to:
       * requests to its blob, dfs, queue, table and file endpoints. Requires exactly one
       * of account_key (requests are signed with SharedKey) or sas_token (appended to
       * each request).
       */
      storage_account: string;
    }

    export namespace SandboxesProxyAzureAccountKeyConfig {
      export interface AccountKey {
        type: 'plaintext' | 'opaque' | 'workspace_secret';

        is_set?: boolean;

        value?: string;
      }
    }

    export interface SandboxesProxyAzureSasConfig {
      sas_token: SandboxesProxyAzureSasConfig.SasToken;

      /**
       * StorageAccount is the storage account static credentials authenticate to:
       * requests to its blob, dfs, queue, table and file endpoints. Requires exactly one
       * of account_key (requests are signed with SharedKey) or sas_token (appended to
       * each request).
       */
      storage_account: string;
    }

    export namespace SandboxesProxyAzureSasConfig {
      export interface SasToken {
        type: 'plaintext' | 'opaque' | 'workspace_secret';

        is_set?: boolean;

        value?: string;
      }
    }

    export interface SandboxesProxyGcpWorkloadIdentityConfig {
      /**
       * WorkloadIdentityProvider federates an OIDC token LangSmith signs for this
       * workspace through Workload Identity Federation instead of a service account key.
       * Use the full resource name:
       * `//iam.googleapis.com/projects/<number>/locations/global/workloadIdentityPools/<pool>/providers/<provider>`.
       * Cannot be changed after creation.
       */
      workload_identity_provider: string;

      /**
       * Scopes are the OAuth scopes requested for the access token. Omit them to use
       * https://www.googleapis.com/auth/cloud-platform.
       */
      scopes?: Array<string>;

      /**
       * ServiceAccountEmail is the service account to impersonate with the federated
       * token. Omit it to use the federated principal directly.
       */
      service_account_email?: string;

      /**
       * SubjectScope picks the token subject the provider trusts: "workspace" (the
       * default) or `"tag:<tag value id>"`, which must be one of the sandbox's
       * tag_value_ids. Only valid with workload_identity_provider.
       */
      subject_scope?: string;
    }

    export interface SandboxesProxyGcpServiceAccountConfig {
      service_account_json: SandboxesProxyGcpServiceAccountConfig.ServiceAccountJson;

      /**
       * Scopes are the OAuth scopes requested for the access token. Omit them to use
       * https://www.googleapis.com/auth/cloud-platform.
       */
      scopes?: Array<string>;
    }

    export namespace SandboxesProxyGcpServiceAccountConfig {
      export interface ServiceAccountJson {
        type: 'plaintext' | 'opaque' | 'workspace_secret';

        is_set?: boolean;

        value?: string;
      }
    }

    export interface Header {
      name: string;

      type: 'plaintext' | 'opaque' | 'workspace_secret';

      is_set?: boolean;

      value?: string;
    }

    export interface Rewrite {
      port: number;

      /**
       * Credentials is what happens to credential headers the sandbox sent, such as
       * Authorization and Cookie: "strip" (the default) removes them, "redact" keeps
       * each with its value replaced by "redacted" (after an auth scheme such as "Bearer
       * "), and "keep" forwards them unchanged.
       */
      credentials?: 'strip' | 'redact' | 'keep';

      /**
       * Host is an HTTPS destination. Exactly one of host and sandbox is set.
       */
      host?: string;

      /**
       * Sandbox is the name or ID of a sandbox to send requests to, over plain HTTP. A
       * sandbox link from this sandbox to that sandbox's port must exist. Exactly one of
       * host and sandbox is set.
       */
      sandbox?: string;
    }
  }
}

export interface SandboxListResponse {
  /**
   * This page of sandboxes.
   */
  items?: Array<SandboxResponse>;

  /**
   * Cursor for the next page, or null on the last page. A non-null value is the only
   * signal that more pages exist. Treat it as opaque.
   */
  next_cursor?: string;

  /**
   * Deprecated: use next_cursor. Offset to request for the next page, or 0 when no
   * pages remain.
   */
  offset?: number;

  /**
   * Deprecated: use items. Duplicates items.
   */
  sandboxes?: Array<SandboxResponse>;
}

export interface SandboxMountConfig {
  auth?: SandboxMountConfig.Auth;

  mounts?: Array<
    | SandboxMountConfig.SandboxapiS3BucketMountSpec
    | SandboxMountConfig.SandboxapiGcsBucketMountSpec
    | SandboxMountConfig.SandboxapiGitRepoMountSpec
    | SandboxMountConfig.SandboxapiContextHubRepoMountSpec
    | SandboxMountConfig.SandboxapiAzureBlobContainerMountSpec
  >;
}

export namespace SandboxMountConfig {
  export interface Auth {
    aws?: Auth.SandboxesSandboxAwsMountRoleAuthConfig | Auth.SandboxesSandboxAwsMountStaticAuthConfig;

    azure?:
      | Auth.SandboxesSandboxAzureMountWorkloadIdentityAuthConfig
      | Auth.SandboxesSandboxAzureMountAccountKeyAuthConfig
      | Auth.SandboxesSandboxAzureMountSasAuthConfig;

    gcp?:
      | Auth.SandboxesSandboxGcpMountWorkloadIdentityAuthConfig
      | Auth.SandboxesSandboxGcpMountServiceAccountAuthConfig;
  }

  export namespace Auth {
    export interface SandboxesSandboxAwsMountRoleAuthConfig {
      /**
       * IAM role to assume with AssumeRoleWithWebIdentity, using a short-lived OIDC
       * token LangSmith signs for this workspace; the role's trust policy must trust
       * LangSmith's issuer for the token subject. LangSmith scopes the credentials to
       * the configured S3 mounts. Mutually exclusive with static credentials, and cannot
       * be changed after creation.
       */
      role_arn: string;

      /**
       * SubjectScope picks the token subject the role trusts: "workspace" (the default)
       * or `"tag:<tag value id>"`, which must be one of the sandbox's tag_value_ids.
       * Only valid with role_arn.
       */
      subject_scope?: string;
    }

    export interface SandboxesSandboxAwsMountStaticAuthConfig {
      access_key_id: SandboxesSandboxAwsMountStaticAuthConfig.AccessKeyID;

      secret_access_key: SandboxesSandboxAwsMountStaticAuthConfig.SecretAccessKey;

      /**
       * IAM role to assume with AssumeRoleWithWebIdentity, using a short-lived OIDC
       * token LangSmith signs for this workspace; the role's trust policy must trust
       * LangSmith's issuer for the token subject. LangSmith scopes the credentials to
       * the configured S3 mounts. Mutually exclusive with static credentials, and cannot
       * be changed after creation.
       */
      role_arn?: '';
    }

    export namespace SandboxesSandboxAwsMountStaticAuthConfig {
      export interface AccessKeyID {
        type: 'plaintext' | 'opaque' | 'workspace_secret';

        is_set?: boolean;

        value?: string;
      }

      export interface SecretAccessKey {
        type: 'plaintext' | 'opaque' | 'workspace_secret';

        is_set?: boolean;

        value?: string;
      }
    }

    export interface SandboxesSandboxAzureMountWorkloadIdentityAuthConfig {
      /**
       * ClientID is the application (client) ID, a GUID, of the app registration or
       * user-assigned managed identity whose federated identity credential trusts
       * LangSmith's issuer. Required with tenant_id.
       */
      client_id: string;

      /**
       * TenantID is the Entra tenant (directory) ID, a GUID. Setting it selects workload
       * identity: LangSmith signs an OIDC token for this workspace and exchanges it at
       * Entra ID for storage access tokens of client_id. Cannot be changed after
       * creation.
       */
      tenant_id: string;

      /**
       * SubjectScope picks the token subject the federated credential trusts:
       * "workspace" (the default) or `"tag:<tag value id>"`, which must be one of the
       * sandbox's tag_value_ids. Only valid with tenant_id.
       */
      subject_scope?: string;
    }

    export interface SandboxesSandboxAzureMountAccountKeyAuthConfig {
      account_key: SandboxesSandboxAzureMountAccountKeyAuthConfig.AccountKey;
    }

    export namespace SandboxesSandboxAzureMountAccountKeyAuthConfig {
      export interface AccountKey {
        type: 'plaintext' | 'opaque' | 'workspace_secret';

        is_set?: boolean;

        value?: string;
      }
    }

    export interface SandboxesSandboxAzureMountSasAuthConfig {
      sas_token: SandboxesSandboxAzureMountSasAuthConfig.SasToken;
    }

    export namespace SandboxesSandboxAzureMountSasAuthConfig {
      export interface SasToken {
        type: 'plaintext' | 'opaque' | 'workspace_secret';

        is_set?: boolean;

        value?: string;
      }
    }

    export interface SandboxesSandboxGcpMountWorkloadIdentityAuthConfig {
      /**
       * WorkloadIdentityProvider federates an OIDC token LangSmith signs for this
       * workspace through Workload Identity Federation instead of a service account key:
       * `//iam.googleapis.com/projects/<number>/locations/global/workloadIdentityPools/<pool>/providers/<provider>`.
       * Mutually exclusive with service_account_json. Cannot be changed after creation.
       */
      workload_identity_provider: string;

      /**
       * ServiceAccountEmail is the service account to impersonate with the federated
       * token. Omit it to use the federated principal directly. Only valid with
       * workload_identity_provider.
       */
      service_account_email?: string;

      /**
       * SubjectScope picks the token subject the provider trusts: "workspace" (the
       * default) or `"tag:<tag value id>"`, which must be one of the sandbox's
       * tag_value_ids. Only valid with workload_identity_provider.
       */
      subject_scope?: string;
    }

    export interface SandboxesSandboxGcpMountServiceAccountAuthConfig {
      service_account_json: SandboxesSandboxGcpMountServiceAccountAuthConfig.ServiceAccountJson;
    }

    export namespace SandboxesSandboxGcpMountServiceAccountAuthConfig {
      export interface ServiceAccountJson {
        type: 'plaintext' | 'opaque' | 'workspace_secret';

        is_set?: boolean;

        value?: string;
      }
    }
  }

  export interface SandboxapiS3BucketMountSpec {
    id: string;

    mount_path: string;

    s3: SandboxapiS3BucketMountSpec.S3;

    type: 's3' | 'gcs' | 'azure_blob' | 'git' | 'contexthub';

    azure_blob?: SandboxapiS3BucketMountSpec.AzureBlob;

    cache?: SandboxapiS3BucketMountSpec.Cache;

    contexthub?: SandboxapiS3BucketMountSpec.Contexthub;

    encryption?: SandboxapiS3BucketMountSpec.Encryption;

    gcs?: SandboxapiS3BucketMountSpec.Gcs;

    git?: SandboxapiS3BucketMountSpec.Git;

    read_only?: boolean;

    /**
     * RefreshIntervalSeconds is the longest a bucket or git mount goes without picking
     * up a change made at its source, such as an object another client added to the
     * bucket. Defaults to 300 for bucket mounts and 30 for git mounts. A bucket mount
     * lists each directory it reads again once per interval, so a short interval on a
     * very large directory slows access to it.
     */
    refresh_interval_seconds?: number;
  }

  export namespace SandboxapiS3BucketMountSpec {
    export interface S3 {
      bucket: string;

      region: string;

      endpoint_url?: string;

      path_style?: boolean;

      prefix?: string;
    }

    export interface AzureBlob {
      container: string;

      /**
       * StorageAccount is the storage account name: 3 to 24 lowercase letters and
       * digits.
       */
      storage_account: string;

      prefix?: string;
    }

    export interface Cache {
      max_size_bytes?: number;

      writeback_seconds?: number;
    }

    export interface Contexthub {
      /**
       * Repo is the Context Hub repository to sync, as "owner/repo" (e.g. "-/my-agent",
       * where "-" is the current workspace). The repo's latest commit tree is mirrored
       * into the mount path.
       */
      repo: string;

      /**
       * InitialPullOnly syncs the repo once at startup instead of polling for updates
       * for the sandbox's lifetime.
       */
      initial_pull_only?: boolean;
    }

    export interface Encryption {
      /**
       * KMSKey is the key to encrypt uploads with. S3 mounts take a KMS key ARN in the
       * mount's region.
       */
      kms_key: string;
    }

    export interface Gcs {
      bucket: string;

      /**
       * Location sends the mount's requests to the regional endpoint
       * `https://storage.<location>.rep.googleapis.com` instead of the global
       * storage.googleapis.com. Set it to the bucket's region, such as europe-west1 or
       * asia-southeast1: a regional endpoint serves only buckets in its location, and is
       * faster for a bucket far from the sandbox. Leave it unset for a multi-region (US,
       * EU, ASIA) or dual-region bucket.
       */
      location?: string;

      prefix?: string;
    }

    export interface Git {
      remote_url: string;

      ref?: Git.Ref;

      /**
       * RefreshIntervalSeconds is equivalent to the mount's refresh_interval_seconds.
       * Set only one of the two.
       */
      refresh_interval_seconds?: number;
    }

    export namespace Git {
      export interface Ref {
        name: string;

        type: 'branch' | 'tag';
      }
    }
  }

  export interface SandboxapiGcsBucketMountSpec {
    id: string;

    gcs: SandboxapiGcsBucketMountSpec.Gcs;

    mount_path: string;

    type: 's3' | 'gcs' | 'azure_blob' | 'git' | 'contexthub';

    azure_blob?: SandboxapiGcsBucketMountSpec.AzureBlob;

    cache?: SandboxapiGcsBucketMountSpec.Cache;

    contexthub?: SandboxapiGcsBucketMountSpec.Contexthub;

    encryption?: SandboxapiGcsBucketMountSpec.Encryption;

    git?: SandboxapiGcsBucketMountSpec.Git;

    read_only?: boolean;

    /**
     * RefreshIntervalSeconds is the longest a bucket or git mount goes without picking
     * up a change made at its source, such as an object another client added to the
     * bucket. Defaults to 300 for bucket mounts and 30 for git mounts. A bucket mount
     * lists each directory it reads again once per interval, so a short interval on a
     * very large directory slows access to it.
     */
    refresh_interval_seconds?: number;

    s3?: SandboxapiGcsBucketMountSpec.S3;
  }

  export namespace SandboxapiGcsBucketMountSpec {
    export interface Gcs {
      bucket: string;

      /**
       * Location sends the mount's requests to the regional endpoint
       * `https://storage.<location>.rep.googleapis.com` instead of the global
       * storage.googleapis.com. Set it to the bucket's region, such as europe-west1 or
       * asia-southeast1: a regional endpoint serves only buckets in its location, and is
       * faster for a bucket far from the sandbox. Leave it unset for a multi-region (US,
       * EU, ASIA) or dual-region bucket.
       */
      location?: string;

      prefix?: string;
    }

    export interface AzureBlob {
      container: string;

      /**
       * StorageAccount is the storage account name: 3 to 24 lowercase letters and
       * digits.
       */
      storage_account: string;

      prefix?: string;
    }

    export interface Cache {
      max_size_bytes?: number;

      writeback_seconds?: number;
    }

    export interface Contexthub {
      /**
       * Repo is the Context Hub repository to sync, as "owner/repo" (e.g. "-/my-agent",
       * where "-" is the current workspace). The repo's latest commit tree is mirrored
       * into the mount path.
       */
      repo: string;

      /**
       * InitialPullOnly syncs the repo once at startup instead of polling for updates
       * for the sandbox's lifetime.
       */
      initial_pull_only?: boolean;
    }

    export interface Encryption {
      /**
       * KMSKey is the key to encrypt uploads with. S3 mounts take a KMS key ARN in the
       * mount's region.
       */
      kms_key: string;
    }

    export interface Git {
      remote_url: string;

      ref?: Git.Ref;

      /**
       * RefreshIntervalSeconds is equivalent to the mount's refresh_interval_seconds.
       * Set only one of the two.
       */
      refresh_interval_seconds?: number;
    }

    export namespace Git {
      export interface Ref {
        name: string;

        type: 'branch' | 'tag';
      }
    }

    export interface S3 {
      bucket: string;

      region: string;

      endpoint_url?: string;

      path_style?: boolean;

      prefix?: string;
    }
  }

  export interface SandboxapiGitRepoMountSpec {
    id: string;

    git: SandboxapiGitRepoMountSpec.Git;

    mount_path: string;

    type: 's3' | 'gcs' | 'azure_blob' | 'git' | 'contexthub';

    azure_blob?: SandboxapiGitRepoMountSpec.AzureBlob;

    cache?: SandboxapiGitRepoMountSpec.Cache;

    contexthub?: SandboxapiGitRepoMountSpec.Contexthub;

    encryption?: SandboxapiGitRepoMountSpec.Encryption;

    gcs?: SandboxapiGitRepoMountSpec.Gcs;

    read_only?: boolean;

    /**
     * RefreshIntervalSeconds is the longest a bucket or git mount goes without picking
     * up a change made at its source, such as an object another client added to the
     * bucket. Defaults to 300 for bucket mounts and 30 for git mounts. A bucket mount
     * lists each directory it reads again once per interval, so a short interval on a
     * very large directory slows access to it.
     */
    refresh_interval_seconds?: number;

    s3?: SandboxapiGitRepoMountSpec.S3;
  }

  export namespace SandboxapiGitRepoMountSpec {
    export interface Git {
      remote_url: string;

      ref?: Git.Ref;

      /**
       * RefreshIntervalSeconds is equivalent to the mount's refresh_interval_seconds.
       * Set only one of the two.
       */
      refresh_interval_seconds?: number;
    }

    export namespace Git {
      export interface Ref {
        name: string;

        type: 'branch' | 'tag';
      }
    }

    export interface AzureBlob {
      container: string;

      /**
       * StorageAccount is the storage account name: 3 to 24 lowercase letters and
       * digits.
       */
      storage_account: string;

      prefix?: string;
    }

    export interface Cache {
      max_size_bytes?: number;

      writeback_seconds?: number;
    }

    export interface Contexthub {
      /**
       * Repo is the Context Hub repository to sync, as "owner/repo" (e.g. "-/my-agent",
       * where "-" is the current workspace). The repo's latest commit tree is mirrored
       * into the mount path.
       */
      repo: string;

      /**
       * InitialPullOnly syncs the repo once at startup instead of polling for updates
       * for the sandbox's lifetime.
       */
      initial_pull_only?: boolean;
    }

    export interface Encryption {
      /**
       * KMSKey is the key to encrypt uploads with. S3 mounts take a KMS key ARN in the
       * mount's region.
       */
      kms_key: string;
    }

    export interface Gcs {
      bucket: string;

      /**
       * Location sends the mount's requests to the regional endpoint
       * `https://storage.<location>.rep.googleapis.com` instead of the global
       * storage.googleapis.com. Set it to the bucket's region, such as europe-west1 or
       * asia-southeast1: a regional endpoint serves only buckets in its location, and is
       * faster for a bucket far from the sandbox. Leave it unset for a multi-region (US,
       * EU, ASIA) or dual-region bucket.
       */
      location?: string;

      prefix?: string;
    }

    export interface S3 {
      bucket: string;

      region: string;

      endpoint_url?: string;

      path_style?: boolean;

      prefix?: string;
    }
  }

  export interface SandboxapiContextHubRepoMountSpec {
    id: string;

    contexthub: SandboxapiContextHubRepoMountSpec.Contexthub;

    mount_path: string;

    type: 's3' | 'gcs' | 'azure_blob' | 'git' | 'contexthub';

    azure_blob?: SandboxapiContextHubRepoMountSpec.AzureBlob;

    cache?: SandboxapiContextHubRepoMountSpec.Cache;

    encryption?: SandboxapiContextHubRepoMountSpec.Encryption;

    gcs?: SandboxapiContextHubRepoMountSpec.Gcs;

    git?: SandboxapiContextHubRepoMountSpec.Git;

    read_only?: boolean;

    /**
     * RefreshIntervalSeconds is the longest a bucket or git mount goes without picking
     * up a change made at its source, such as an object another client added to the
     * bucket. Defaults to 300 for bucket mounts and 30 for git mounts. A bucket mount
     * lists each directory it reads again once per interval, so a short interval on a
     * very large directory slows access to it.
     */
    refresh_interval_seconds?: number;

    s3?: SandboxapiContextHubRepoMountSpec.S3;
  }

  export namespace SandboxapiContextHubRepoMountSpec {
    export interface Contexthub {
      /**
       * Repo is the Context Hub repository to sync, as "owner/repo" (e.g. "-/my-agent",
       * where "-" is the current workspace). The repo's latest commit tree is mirrored
       * into the mount path.
       */
      repo: string;

      /**
       * InitialPullOnly syncs the repo once at startup instead of polling for updates
       * for the sandbox's lifetime.
       */
      initial_pull_only?: boolean;
    }

    export interface AzureBlob {
      container: string;

      /**
       * StorageAccount is the storage account name: 3 to 24 lowercase letters and
       * digits.
       */
      storage_account: string;

      prefix?: string;
    }

    export interface Cache {
      max_size_bytes?: number;

      writeback_seconds?: number;
    }

    export interface Encryption {
      /**
       * KMSKey is the key to encrypt uploads with. S3 mounts take a KMS key ARN in the
       * mount's region.
       */
      kms_key: string;
    }

    export interface Gcs {
      bucket: string;

      /**
       * Location sends the mount's requests to the regional endpoint
       * `https://storage.<location>.rep.googleapis.com` instead of the global
       * storage.googleapis.com. Set it to the bucket's region, such as europe-west1 or
       * asia-southeast1: a regional endpoint serves only buckets in its location, and is
       * faster for a bucket far from the sandbox. Leave it unset for a multi-region (US,
       * EU, ASIA) or dual-region bucket.
       */
      location?: string;

      prefix?: string;
    }

    export interface Git {
      remote_url: string;

      ref?: Git.Ref;

      /**
       * RefreshIntervalSeconds is equivalent to the mount's refresh_interval_seconds.
       * Set only one of the two.
       */
      refresh_interval_seconds?: number;
    }

    export namespace Git {
      export interface Ref {
        name: string;

        type: 'branch' | 'tag';
      }
    }

    export interface S3 {
      bucket: string;

      region: string;

      endpoint_url?: string;

      path_style?: boolean;

      prefix?: string;
    }
  }

  export interface SandboxapiAzureBlobContainerMountSpec {
    id: string;

    azure_blob: SandboxapiAzureBlobContainerMountSpec.AzureBlob;

    mount_path: string;

    type: 's3' | 'gcs' | 'azure_blob' | 'git' | 'contexthub';

    cache?: SandboxapiAzureBlobContainerMountSpec.Cache;

    contexthub?: SandboxapiAzureBlobContainerMountSpec.Contexthub;

    encryption?: SandboxapiAzureBlobContainerMountSpec.Encryption;

    gcs?: SandboxapiAzureBlobContainerMountSpec.Gcs;

    git?: SandboxapiAzureBlobContainerMountSpec.Git;

    read_only?: boolean;

    /**
     * RefreshIntervalSeconds is the longest a bucket or git mount goes without picking
     * up a change made at its source, such as an object another client added to the
     * bucket. Defaults to 300 for bucket mounts and 30 for git mounts. A bucket mount
     * lists each directory it reads again once per interval, so a short interval on a
     * very large directory slows access to it.
     */
    refresh_interval_seconds?: number;

    s3?: SandboxapiAzureBlobContainerMountSpec.S3;
  }

  export namespace SandboxapiAzureBlobContainerMountSpec {
    export interface AzureBlob {
      container: string;

      /**
       * StorageAccount is the storage account name: 3 to 24 lowercase letters and
       * digits.
       */
      storage_account: string;

      prefix?: string;
    }

    export interface Cache {
      max_size_bytes?: number;

      writeback_seconds?: number;
    }

    export interface Contexthub {
      /**
       * Repo is the Context Hub repository to sync, as "owner/repo" (e.g. "-/my-agent",
       * where "-" is the current workspace). The repo's latest commit tree is mirrored
       * into the mount path.
       */
      repo: string;

      /**
       * InitialPullOnly syncs the repo once at startup instead of polling for updates
       * for the sandbox's lifetime.
       */
      initial_pull_only?: boolean;
    }

    export interface Encryption {
      /**
       * KMSKey is the key to encrypt uploads with. S3 mounts take a KMS key ARN in the
       * mount's region.
       */
      kms_key: string;
    }

    export interface Gcs {
      bucket: string;

      /**
       * Location sends the mount's requests to the regional endpoint
       * `https://storage.<location>.rep.googleapis.com` instead of the global
       * storage.googleapis.com. Set it to the bucket's region, such as europe-west1 or
       * asia-southeast1: a regional endpoint serves only buckets in its location, and is
       * faster for a bucket far from the sandbox. Leave it unset for a multi-region (US,
       * EU, ASIA) or dual-region bucket.
       */
      location?: string;

      prefix?: string;
    }

    export interface Git {
      remote_url: string;

      ref?: Git.Ref;

      /**
       * RefreshIntervalSeconds is equivalent to the mount's refresh_interval_seconds.
       * Set only one of the two.
       */
      refresh_interval_seconds?: number;
    }

    export namespace Git {
      export interface Ref {
        name: string;

        type: 'branch' | 'tag';
      }
    }

    export interface S3 {
      bucket: string;

      region: string;

      endpoint_url?: string;

      path_style?: boolean;

      prefix?: string;
    }
  }
}

export interface SandboxResponse {
  id?: string;

  /**
   * AccessDelegation is the LangSmith access this sandbox was granted, absent when
   * it has none. It is reported exactly as it was requested at create.
   */
  access_delegation?: SandboxResponse.AccessDelegation;

  /**
   * Architecture is the CPU architecture the sandbox runs on, that of the snapshot
   * it was created from. Absent when that snapshot predates recording its
   * architecture or no longer exists.
   */
  architecture?: 'amd64' | 'arm64';

  cpu_millicores?: number;

  created_at?: string;

  created_by?: string;

  dataplane_url?: string;

  delete_after_stop_seconds?: number;

  fs_capacity_bytes?: number;

  idle_ttl_seconds?: number;

  labels?: { [key: string]: string };

  mem_bytes?: number;

  mount_config?: SandboxMountConfig;

  name?: string;

  /**
   * NestedVirtualization reports whether the sandbox asked to run virtual machines
   * of its own. It takes effect only while its organization has nested
   * virtualization enabled, from the sandbox's next start.
   */
  nested_virtualization?: boolean;

  /**
   * Persistent reports whether the sandbox keeps its filesystem across stops. When
   * false, its writes are discarded whenever it stops and it is not charged for
   * storage.
   */
  persistent?: boolean;

  preserve_memory_on_stop?: boolean;

  proxy_config?: ProxyConfig;

  /**
   * RunConfig is what the sandbox's commands run with: the user, working directory
   * and base env beneath env_vars.
   */
  run_config?: SandboxResponse.RunConfig;

  size_class?: string;

  snapshot_id?: string;

  /**
   * StartupCommand is the command the sandbox keeps running in the background.
   * Absent when it has none.
   */
  startup_command?: string | Array<string>;

  status?: string;

  status_message?: string;

  stopped_at?: string;

  updated_at?: string;

  updated_by?: string;

  vcpus?: number;

  /**
   * Volumes (beta) are the volumes attached to the sandbox, in slot order. Absent
   * when the workspace does not have sandbox volumes enabled.
   */
  volumes?: Array<SandboxResponse.Volume>;
}

export namespace SandboxResponse {
  /**
   * AccessDelegation is the LangSmith access this sandbox was granted, absent when
   * it has none. It is reported exactly as it was requested at create.
   */
  export interface AccessDelegation {
    mode: 'EXPLICIT';

    permissions: Array<string>;
  }

  /**
   * RunConfig is what the sandbox's commands run with: the user, working directory
   * and base env beneath env_vars.
   */
  export interface RunConfig {
    env_vars?: { [key: string]: string };

    user?: string;

    work_dir?: string;
  }

  export interface Volume {
    mount_path?: string;

    /**
     * @deprecated ReadOnly reports whether the volume is mounted read-only.
     * Deprecated: multi-sandbox access is moving to volume-level access_mode.
     */
    read_only?: boolean;

    volume_id?: string;

    volume_name?: string;
  }
}

export interface SandboxStatusResponse {
  status?: string;

  status_message?: string;
}

export interface ServiceURLResponse {
  /**
   * Token and ExpiresAt are empty in LangSmith login mode (no token is minted).
   */
  token?: string;

  /**
   * Access echoes the enabled LangSmith login level ("restricted"/"workspace");
   * omitted in token mode.
   */
  access?: 'restricted' | 'workspace';

  browser_url?: string;

  /**
   * EmbedOrigins echoes the origins that may embed the URL, normalized; omitted when
   * there are none.
   */
  embed_origins?: Array<string>;

  /**
   * EmbedURL opens the service in an iframe: the token rides the URL fragment, which
   * no server, log or Referer header sees, and the page it loads trades it for the
   * cookie. Append &redirect=/path to land elsewhere than /. Omitted in LangSmith
   * login mode.
   */
  embed_url?: string;

  expires_at?: string;

  service_url?: string;
}

export interface SnapshotListResponse {
  /**
   * This page of snapshots.
   */
  items?: Array<SnapshotResponse>;

  /**
   * Cursor for the next page, or null on the last page. A non-null value is the only
   * signal that more pages exist. Treat it as opaque.
   */
  next_cursor?: string;

  /**
   * Deprecated: use next_cursor. Offset to request for the next page, or 0 when no
   * pages remain.
   */
  offset?: number;

  /**
   * Deprecated: use items. Duplicates items.
   */
  snapshots?: Array<SnapshotResponse>;
}

export interface SnapshotResponse {
  id?: string;

  /**
   * Architecture is the CPU architecture the snapshot is built for, which sandboxes
   * created from it run on. A snapshot captured from a sandbox takes that sandbox's.
   * Absent on snapshots that predate recording it.
   */
  architecture?: 'amd64' | 'arm64';

  created_at?: string;

  created_by?: string;

  /**
   * Description says what this snapshot's image can do, so a caller can hand it to
   * an agent as a capability summary.
   */
  description?: string;

  docker_image?: string;

  fs_capacity_bytes?: number;

  fs_used_bytes?: number;

  image_digest?: string;

  /**
   * The settings this snapshot carries, in include terms: sandboxes created from it
   * start with each one their create request leaves unset. Env var values are never
   * returned.
   */
  included?: Array<'mounts' | 'proxy_config' | 'env_vars' | 'resources' | 'lifecycle' | 'labels'>;

  labels?: { [key: string]: string };

  /**
   * MemorySnapshotSizeBytes is non-nil iff the snapshot holds VM memory state it can
   * still restore: it was captured with include_memory, and the memory has not
   * expired. Memory expires 7 days after capture and is then deleted, and sandboxes
   * created from the snapshot cold-boot; nil means rootfs only.
   */
  memory_snapshot_size_bytes?: number;

  /**
   * The mount_config sandboxes created from this snapshot start with when their
   * create request has none, with secret values redacted. Present only on snapshots
   * captured with include "mounts" or "all" from a sandbox that had mounts.
   */
  mount_config?: SandboxMountConfig;

  name?: string;

  /**
   * NestedVirtualization reports whether sandboxes created from this snapshot ask to
   * run virtual machines of their own when their create request leaves it unset. A
   * snapshot captured from a sandbox takes that sandbox's setting.
   */
  nested_virtualization?: boolean;

  /**
   * The proxy_config sandboxes created from this snapshot start with when their
   * create request has none, with secret values redacted. Present only on snapshots
   * captured with include "proxy_config" or "all".
   */
  proxy_config?: ProxyConfig;

  registry_id?: string;

  /**
   * RunConfig is what sandboxes from this snapshot boot with. Absent on snapshots
   * built before it was recorded, which run as root with their own env.
   */
  run_config?: SnapshotResponse.RunConfig;

  source_sandbox_id?: string;

  /**
   * StartupCommand is what sandboxes from this snapshot keep running in the
   * background, unless their create request sets their own. Absent when it carries
   * none.
   */
  startup_command?: string | Array<string>;

  status?: string;

  status_message?: string;

  /**
   * Tags currently resolving to this snapshot, under Name. A snapshot with no tags
   * is dangling — addressable only by id.
   */
  tags?: Array<string>;

  updated_at?: string;
}

export namespace SnapshotResponse {
  /**
   * RunConfig is what sandboxes from this snapshot boot with. Absent on snapshots
   * built before it was recorded, which run as root with their own env.
   */
  export interface RunConfig {
    env_vars?: { [key: string]: string };

    user?: string;

    work_dir?: string;
  }
}

export interface SandboxListUsageCostsResponse {
  /**
   * Recorded compute usage in LangSmith Compute Units (LCU), as a decimal string
   * with up to six fractional digits and trailing zeros omitted. Snapshots return
   * "0".
   */
  lcu: string;

  /**
   * Allocated storage usage in LangSmith Storage Units (LSU), as a decimal string
   * with up to six fractional digits and trailing zeros omitted.
   */
  lsu: string;

  period_start: string;

  resource_id: string;

  resource_type: 'SANDBOX' | 'SNAPSHOT';

  /**
   * Recorded compute usage in Standard Units, as a decimal string, separate from
   * LCU. Null means complete Standard compute usage is unavailable; "0" means known
   * zero usage.
   */
  compute_standard_units?: string | null;

  /**
   * Memory usage in GiB-hours, as a decimal string. Available with RESOURCE
   * granularity; null means complete usage is unavailable.
   */
  memory_gib_hours?: string | null;

  /**
   * Recorded storage usage in GiB-hours from hourly samples, including checkpoints.
   * Available with RESOURCE granularity. Missing intervals are excluded; null means
   * no usable measurements are available.
   */
  storage_gib_hours?: string | null;

  /**
   * Allocated storage usage in Standard Units, as a decimal string, separate from
   * LSU. Null means complete Standard storage usage is unavailable; "0" means known
   * zero usage.
   */
  storage_standard_units?: string | null;

  /**
   * CPU usage in vCPU-hours, as a decimal string. Available with RESOURCE
   * granularity; null means complete usage is unavailable.
   */
  vcpu_hours?: string | null;
}

export interface SandboxRetrieveUsageResponse {
  cpu_limit_millicores?: number;

  cpu_used_millicores?: number;

  memory_limit_bytes?: number;

  memory_used_bytes?: number;

  pools_count?: number;

  registries_count?: number;

  sandbox_direct_count?: number;

  sandbox_pool_replicas_count?: number;

  sandbox_running_count?: number;

  sandbox_stopped_count?: number;

  sandboxes_limit?: number;

  sandboxes_used?: number;

  snapshots_count?: number;

  templates_count?: number;
}

export interface SandboxListUsageCostsParams extends ItemsCursorGetPaginationParams {
  /**
   * Exclusive RFC3339 end time; the range must not exceed 31 days
   */
  end_time: string;

  /**
   * Inclusive RFC3339 start time
   */
  start_time: string;

  /**
   * HOUR returns hourly buckets. RESOURCE sums each resource over the requested
   * interval and sets period_start to start_time.
   */
  granularity?: 'HOUR' | 'RESOURCE';

  /**
   * Include bounded daily physical usage for the top 10 resources per metric and
   * Other. Requires RESOURCE and include_totals. Omitted when unrestricted access or
   * service support is unavailable. CLI: use --format raw to show this summary.
   */
  include_daily?: boolean;

  /**
   * Include usage totals across the filtered interval (RESOURCE only). Omitted when
   * unrestricted resource access cannot be verified or the service does not support
   * totals. CLI: use --format raw to show this summary.
   */
  include_totals?: boolean;

  /**
   * Resource UUID filter; repeat this parameter up to 100 times
   */
  resource_ids?: Array<string>;

  /**
   * Resource type filter
   */
  resource_type?: 'SANDBOX' | 'SNAPSHOT';
}

Sandboxes.Commands = Commands;
Sandboxes.CommandHistoryResource = CommandHistoryResource;
Sandboxes.NetworkLogs = NetworkLogs;
Sandboxes.Boxes = Boxes;
Sandboxes.Volumes = Volumes;
Sandboxes.Registries = Registries;
Sandboxes.Snapshots = Snapshots;

export declare namespace Sandboxes {
  export {
    type DownloadURLResponse as DownloadURLResponse,
    type ProxyConfig as ProxyConfig,
    type SandboxListResponse as SandboxListResponse,
    type SandboxMountConfig as SandboxMountConfig,
    type SandboxResponse as SandboxResponse,
    type SandboxStatusResponse as SandboxStatusResponse,
    type ServiceURLResponse as ServiceURLResponse,
    type SnapshotListResponse as SnapshotListResponse,
    type SnapshotResponse as SnapshotResponse,
    type SandboxListUsageCostsResponse as SandboxListUsageCostsResponse,
    type SandboxRetrieveUsageResponse as SandboxRetrieveUsageResponse,
    type SandboxListUsageCostsResponsesItemsCursorGetPagination as SandboxListUsageCostsResponsesItemsCursorGetPagination,
    type SandboxListUsageCostsParams as SandboxListUsageCostsParams,
  };

  export {
    Commands as Commands,
    type CommandCreateResponse as CommandCreateResponse,
    type CommandCreateParams as CommandCreateParams,
  };

  export {
    CommandHistoryResource as CommandHistoryResource,
    type CommandHistory as CommandHistory,
    type CommandHistoryQueryResponse as CommandHistoryQueryResponse,
    type CommandHistoryRetrieveOutputResponse as CommandHistoryRetrieveOutputResponse,
    type CommandHistoryRetrieveParams as CommandHistoryRetrieveParams,
    type CommandHistoryQueryParams as CommandHistoryQueryParams,
    type CommandHistoryRetrieveOutputParams as CommandHistoryRetrieveOutputParams,
  };

  export {
    NetworkLogs as NetworkLogs,
    type NetworkActivity as NetworkActivity,
    type NetworkLogQueryResponse as NetworkLogQueryResponse,
    type NetworkLogRetrieveParams as NetworkLogRetrieveParams,
    type NetworkLogQueryParams as NetworkLogQueryParams,
  };

  export {
    Boxes as Boxes,
    type BoxBatchDeleteResponse as BoxBatchDeleteResponse,
    type BoxListServiceURLsResponse as BoxListServiceURLsResponse,
    type BoxListServiceURLsResponsesItemsCursorGetPagination as BoxListServiceURLsResponsesItemsCursorGetPagination,
    type BoxCreateParams as BoxCreateParams,
    type BoxUpdateParams as BoxUpdateParams,
    type BoxListParams as BoxListParams,
    type BoxBatchDeleteParams as BoxBatchDeleteParams,
    type BoxCreateSnapshotParams as BoxCreateSnapshotParams,
    type BoxDeleteServiceURLParams as BoxDeleteServiceURLParams,
    type BoxGenerateDownloadURLParams as BoxGenerateDownloadURLParams,
    type BoxGenerateServiceURLParams as BoxGenerateServiceURLParams,
    type BoxListServiceURLsParams as BoxListServiceURLsParams,
  };

  export {
    Volumes as Volumes,
    type VolumeResponse as VolumeResponse,
    type VolumeResponsesItemsCursorGetPagination as VolumeResponsesItemsCursorGetPagination,
    type VolumeCreateParams as VolumeCreateParams,
    type VolumeUpdateParams as VolumeUpdateParams,
    type VolumeListParams as VolumeListParams,
    type VolumeCloneParams as VolumeCloneParams,
  };

  export {
    Registries as Registries,
    type RegistryListResponse as RegistryListResponse,
    type RegistryResponse as RegistryResponse,
    type RegistryCreateParams as RegistryCreateParams,
    type RegistryUpdateParams as RegistryUpdateParams,
    type RegistryListParams as RegistryListParams,
  };

  export {
    Snapshots as Snapshots,
    type SnapshotRetrieveByNameResponse as SnapshotRetrieveByNameResponse,
    type SnapshotCreateParams as SnapshotCreateParams,
    type SnapshotListParams as SnapshotListParams,
  };
}
