// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../../core/resource';
import { APIPromise } from '../../core/api-promise';
import {
  ItemsCursorGetPagination,
  type ItemsCursorGetPaginationParams,
  PagePromise,
} from '../../core/pagination';
import { RequestOptions } from '../../internal/request-options';
import { path } from '../../internal/utils/path';

export class Agents extends APIResource {
  /**
   * Returns the specified agent: its metadata (name, description, permissions,
   * runtime, extras) plus the parsed file tree (system prompt, tools, subagents,
   * skills) at the latest commit. Pass `include=owner` to resolve `owner_id` into an
   * `owner` object, and/or `include=files` to also receive the raw file map. For
   * agents shared from another workspace, the response is read-only and contains
   * only files stored directly in the home workspace's agent repository, not linked
   * files.
   *
   * Responses include `system_prompt` and `instructions` with the same value;
   * `instructions` is deprecated.
   *
   * @example
   * ```ts
   * const agent = await client.fleet.agents.retrieve(
   *   '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
   * );
   * ```
   */
  retrieve(
    agentID: string,
    query: AgentRetrieveParams | null | undefined = {},
    options?: RequestOptions,
  ): APIPromise<AgentRetrieveResponse> {
    return this._client.get(path`/v1/fleet/agents/${agentID}`, { query, ...options });
  }

  /**
   * Returns the agents the authenticated user has access to. The default
   * `audience=user` view returns the agents the caller owns plus any agents that
   * have been directly shared with the caller via `permissions.shared_users`. With
   * per-resource grants enabled, this view also includes available agents shared
   * from other workspaces in the same organization; these appear with
   * `access_level=read`. The alternate `audience=tenant` view returns only the
   * workspace-shared agents (those whose `permissions.visibility` is `tenant`). The
   * `audience=workspace_admin` view returns every agent in the workspace, including
   * private agents the caller can't otherwise see. It requires `fleet-agents:read`
   * and `workspaces:resources:read-metadata`. This access is audited. System-created
   * defaults are always excluded.
   *
   * Each item carries two caller-relative fields that describe the authenticated
   * user's relationship to that agent:
   *
   * - `is_owner` — `true` if the caller is the agent's owner.
   * - `access_level` — one of `read`, `run`, or `write`. Owners get `write`. Direct
   *   shares get the level matching the `shared_users` list they appear in.
   *   Tenant-shared rows get the agent's `tenant_access_level`. The maximum
   *   applicable level always wins. Empty in the `audience=workspace_admin` view
   *   when the caller has no access to the agent.
   *
   * Results are cursor-paginated. Pass the `cursor` value from the previous response
   * to fetch the next page; `next_cursor` is omitted when no further pages exist.
   *
   * Known limit: a list returns at most 500 agents across all pages and scans at
   * most 5,000 agents in the workspace to find them. Agents past those limits are
   * not returned, even when the caller has access to them. Narrow the list with
   * `name` or `id`. Cross-workspace discovery is best effort and checks at most
   * 5,000 shared agents for list details.
   *
   * @example
   * ```ts
   * // Automatically fetches more pages as needed.
   * for await (const agentListResponse of client.fleet.agents.list()) {
   *   // ...
   * }
   * ```
   */
  list(
    query: AgentListParams | null | undefined = {},
    options?: RequestOptions,
  ): PagePromise<AgentListResponsesItemsCursorGetPagination, AgentListResponse> {
    return this._client.getAPIList('/v1/fleet/agents', ItemsCursorGetPagination<AgentListResponse>, {
      query,
      ...options,
    });
  }
}

export type AgentListResponsesItemsCursorGetPagination = ItemsCursorGetPagination<AgentListResponse>;

export interface AgentRetrieveResponse {
  id?: string;

  /**
   * The caller's access level on this agent.
   */
  access_level?: 'read' | 'run' | 'write';

  archived_at?: string;

  backend?: AgentRetrieveResponse.Backend;

  /**
   * True when the caller may share or delete this agent. Set only when per-resource
   * grants are enabled.
   */
  can_manage?: boolean;

  created_at?: string;

  description?: string;

  display?: AgentRetrieveResponse.Display;

  extras?: { [key: string]: unknown };

  /**
   * Raw file map. Returned only when `include_files=true`.
   */
  files?: { [key: string]: AgentRetrieveResponse.Files };

  /**
   * Deprecated: use `system_prompt`. Echoed alongside `system_prompt` with the same
   * value for backwards compatibility.
   */
  instructions?: string;

  /**
   * True when the caller owns this agent.
   */
  is_owner?: boolean;

  /**
   * True when a workspace admin has locked the agent. A locked agent can't start
   * runs or call tools.
   */
  locked?: boolean;

  locked_at?: string;

  /**
   * The user who locked the agent. Empty when a service API key locked it.
   */
  locked_by?: string;

  /**
   * The service API key that locked the agent, when no user did.
   */
  locked_by_api_key_id?: string;

  model?: AgentRetrieveResponse.Model;

  name?: string;

  options?: AgentRetrieveResponse.Options;

  owner?: AgentRetrieveResponse.Owner;

  owner_id?: string;

  permissions?: AgentRetrieveResponse.Permissions;

  registry?: AgentRetrieveResponse.Registry;

  /**
   * Opaque identifier for the agent's current revision.
   */
  revision?: string;

  /**
   * Subagents parsed from `subagents/<name>/AGENTS.md` +
   * `subagents/<name>/tools.json`.
   */
  subagents?: Array<AgentRetrieveResponse.Subagent>;

  /**
   * Agent system prompt parsed from `AGENTS.md`.
   */
  system_prompt?: string;

  /**
   * Tool config parsed from `tools.json`.
   */
  tools?: AgentRetrieveResponse.Tools;

  /**
   * The tracing project the agent's runs are traced to.
   */
  tracing?: AgentRetrieveResponse.Tracing;

  updated_at?: string;
}

export namespace AgentRetrieveResponse {
  export interface Backend {
    /**
     * Only for computer_environment. Omit on create to inherit the workspace default.
     * On PATCH, null inherits the default and omitting it keeps the selection. Reads
     * omit it when inheriting the workspace default.
     */
    computer_environment?: Backend.ComputerEnvironment | null;

    /**
     * Required for both computer backends; computer_environment accepts only scope.
     */
    sandbox_config?: Backend.SandboxConfig;

    /**
     * Defaults to state: no computer, files scoped to a thread. sandbox uses an
     * isolated computer; computer_environment uses a workspace-managed environment.
     */
    type?: 'state' | 'sandbox' | 'computer_environment';
  }

  export namespace Backend {
    /**
     * Only for computer_environment. Omit on create to inherit the workspace default.
     * On PATCH, null inherits the default and omitting it keeps the selection. Reads
     * omit it when inheriting the workspace default.
     */
    export interface ComputerEnvironment {
      id: string;
    }

    /**
     * Required for both computer backends; computer_environment accepts only scope.
     */
    export interface SandboxConfig {
      /**
       * Time after a sandbox is stopped before it is deleted, in seconds. Omit it to use
       * the platform default. Set it to 0 to disable automatic deletion.
       */
      delete_after_stop_seconds?: number;

      /**
       * Idle timeout after which an unused sandbox is paused, in seconds.
       */
      idle_ttl_seconds?: number;

      /**
       * Sandbox policies governing tool execution.
       */
      policy_ids?: Array<string>;

      /**
       * Pinned sandbox instance the agent reuses across runs. When omitted for an
       * agent-scoped sandbox, the server provisions one before returning the agent.
       */
      sandbox_id?: string;

      /**
       * Server-generated slug used to address a provisioned agent-scoped sandbox.
       */
      sandbox_slug?: string;

      /**
       * Required for sandbox and computer_environment: thread isolates each thread;
       * agent shares one computer across threads.
       */
      scope?: 'thread' | 'agent';

      /**
       * Snapshot used when creating new sandbox-backed computers.
       */
      snapshot_id?: string;

      /**
       * Current state of a server-provisioned agent-scoped sandbox.
       */
      status?: string;
    }
  }

  export interface Display {
    icon?: string;

    icon_color?: string;
  }

  export interface Files {
    /**
     * Optional pin to a specific skill commit (`type=skill` only). Defaults to the
     * repo's latest commit.
     */
    commit_id?: string;

    /**
     * File contents as a UTF-8 string, or base64 when `encoding` is `base64`. Required
     * for `file` entries; must be empty for `skill` entries.
     */
    content?: string;

    /**
     * `base64` when `content` is base64-encoded binary content; omitted for text.
     */
    encoding?: 'utf-8' | 'base64';

    /**
     * Workspace skill repo handle. Required when `type=skill`, otherwise empty.
     * Resolve it with `GET /v1/fleet/skills/{skill_id}` — a skill's id is its
     * repo_handle.
     */
    repo_handle?: string;

    /**
     * Entry kind. `file` (default) carries inline `content`; `skill` links a shared
     * workspace skill repo via `repo_handle`.
     */
    type?: 'file' | 'skill';
  }

  export interface Model {
    /**
     * Model id from GET /v1/fleet/models. Built-in ids are `provider:model` (e.g.
     * anthropic:claude-sonnet-4-6); workspace (custom) models use the workspace model
     * id.
     */
    id?: string;
  }

  export interface Options {
    /**
     * Whether the agent records run inputs/outputs to its tracing project.
     */
    trace_inputs_outputs?: boolean;

    /**
     * Default IANA timezone for runs that don't supply one (e.g. trigger-fired runs
     * with no browser). Interactive runs inject the live timezone per-run and override
     * this. Defaults to UTC on create when omitted.
     */
    user_timezone?: string;
  }

  export interface Owner {
    id?: string;

    name?: string;
  }

  export interface Permissions {
    /**
     * Whose credentials the agent runs with. `personal` (the default) uses the calling
     * user's own credentials; `shared` uses a fixed, shared set of credentials, so
     * every caller runs the agent as the same account.
     */
    identity?: 'personal' | 'shared';

    /**
     * Per-user access grants, applied on top of `visibility`.
     */
    shared_users?: Permissions.SharedUsers;

    /**
     * Access level every workspace member gets when `visibility` is `tenant`. `read`
     * (the default) allows viewing, `run` adds running, and `write` adds editing; each
     * level includes the ones before it.
     */
    tenant_access_level?: 'read' | 'run' | 'write';

    /**
     * Where the agent is published. `user` (the default) keeps it private to its
     * owner; `tenant` publishes it to the whole workspace, where every member gets
     * `tenant_access_level`.
     */
    visibility?: 'tenant' | 'user';
  }

  export namespace Permissions {
    /**
     * Per-user access grants, applied on top of `visibility`.
     */
    export interface SharedUsers {
      /**
       * User IDs that can view the agent.
       */
      read?: Array<string>;

      /**
       * User IDs that can view and run the agent.
       */
      run?: Array<string>;

      /**
       * Deprecated: use `write`. Accepted on input and echoed on output for backwards
       * compatibility; `update` and `write` resolve to the same users.
       */
      update?: Array<string>;

      /**
       * User IDs that can view, run, and edit the agent.
       */
      write?: Array<string>;
    }
  }

  export interface Registry {
    id?: string;

    environments?: Array<Registry.Environment>;

    name?: string;

    source_type?: 'lsd' | 'mda' | 'external' | 'fleet';

    tag_key_id?: string;

    tag_value_id?: string;
  }

  export namespace Registry {
    export interface Environment {
      id?: string;

      agent_id?: string;

      environment?: 'local' | 'development' | 'staging' | 'production';

      tracer_session_id?: string;

      tracer_session_name?: string;
    }
  }

  export interface Subagent {
    /**
     * Short human-readable description.
     */
    description?: string;

    /**
     * Deprecated: use `system_prompt`. Accepted for backwards compatibility;
     * `system_prompt` takes precedence when both are set.
     */
    instructions?: string;

    /**
     * Model for this subagent. Inherits the parent agent's model when omitted.
     */
    model?: Subagent.Model;

    /**
     * Subagent slug. Becomes `subagents/<name>/AGENTS.md`.
     */
    name?: string;

    /**
     * Subagent system prompt. Written to `subagents/<name>/AGENTS.md`.
     */
    system_prompt?: string;

    /**
     * Subagent tool config. Written to `subagents/<name>/tools.json`.
     */
    tools?: Subagent.Tools;
  }

  export namespace Subagent {
    /**
     * Model for this subagent. Inherits the parent agent's model when omitted.
     */
    export interface Model {
      /**
       * Model id from GET /v1/fleet/models. Built-in ids are `provider:model` (e.g.
       * anthropic:claude-sonnet-4-6); workspace (custom) models use the workspace model
       * id.
       */
      id?: string;
    }

    /**
     * Subagent tool config. Written to `subagents/<name>/tools.json`.
     */
    export interface Tools {
      /**
       * Per-tool interrupt rules keyed by tool name. Each value is `true` (require
       * approval before the tool runs) / `false` (run automatically), or an object with
       * `allowed_decisions` (subset of approve/edit/reject/respond), `description`, and
       * `args_schema`. `{}` = no interrupts.
       */
      interrupt_config?: unknown;

      /**
       * MCP tools available to the agent. Serialised to `tools.json`.
       */
      tools?: Array<Tools.Tool>;
    }

    export namespace Tools {
      export interface Tool {
        /**
         * Display name for the tool. Defaults to the tool name when empty.
         */
        display_name?: string;

        /**
         * Display name for the MCP server. Defaults to the URL when empty.
         */
        mcp_server_name?: string;

        /**
         * URL of the MCP server hosting this tool.
         */
        mcp_server_url?: string;

        /**
         * Tool name as exposed by the MCP server.
         */
        name?: string;
      }
    }
  }

  /**
   * Tool config parsed from `tools.json`.
   */
  export interface Tools {
    /**
     * Per-tool interrupt rules keyed by tool name. Each value is `true` (require
     * approval before the tool runs) / `false` (run automatically), or an object with
     * `allowed_decisions` (subset of approve/edit/reject/respond), `description`, and
     * `args_schema`. `{}` = no interrupts.
     */
    interrupt_config?: unknown;

    /**
     * MCP tools available to the agent. Serialised to `tools.json`.
     */
    tools?: Array<Tools.Tool>;
  }

  export namespace Tools {
    export interface Tool {
      /**
       * Display name for the tool. Defaults to the tool name when empty.
       */
      display_name?: string;

      /**
       * Display name for the MCP server. Defaults to the URL when empty.
       */
      mcp_server_name?: string;

      /**
       * URL of the MCP server hosting this tool.
       */
      mcp_server_url?: string;

      /**
       * Tool name as exposed by the MCP server.
       */
      name?: string;
    }
  }

  /**
   * The tracing project the agent's runs are traced to.
   */
  export interface Tracing {
    /**
     * `dedicated` when the agent traces to its own project; `fleet` when it traces to
     * the workspace's shared `fleet` project.
     */
    mode?: 'dedicated' | 'fleet';

    /**
     * The tracing project's ID. Set only in `dedicated` mode.
     */
    project_id?: string;

    /**
     * The tracing project's name.
     */
    project_name?: string;
  }
}

export interface AgentListResponse {
  id?: string;

  /**
   * The caller's access level on this agent.
   */
  access_level?: 'read' | 'run' | 'write';

  archived_at?: string;

  backend?: AgentListResponse.Backend;

  /**
   * True when the caller may share or delete this agent. Set only when per-resource
   * grants are enabled.
   */
  can_manage?: boolean;

  created_at?: string;

  description?: string;

  display?: AgentListResponse.Display;

  extras?: { [key: string]: unknown };

  /**
   * True when the caller owns this agent.
   */
  is_owner?: boolean;

  /**
   * True when a workspace admin has locked the agent. A locked agent can't start
   * runs or call tools.
   */
  locked?: boolean;

  locked_at?: string;

  /**
   * The user who locked the agent. Empty when a service API key locked it.
   */
  locked_by?: string;

  /**
   * The service API key that locked the agent, when no user did.
   */
  locked_by_api_key_id?: string;

  model?: AgentListResponse.Model;

  name?: string;

  options?: AgentListResponse.Options;

  owner?: AgentListResponse.Owner;

  owner_id?: string;

  permissions?: AgentListResponse.Permissions;

  /**
   * The tracing project the agent's runs are traced to.
   */
  tracing?: AgentListResponse.Tracing;

  updated_at?: string;
}

export namespace AgentListResponse {
  export interface Backend {
    /**
     * Only for computer_environment. Omit on create to inherit the workspace default.
     * On PATCH, null inherits the default and omitting it keeps the selection. Reads
     * omit it when inheriting the workspace default.
     */
    computer_environment?: Backend.ComputerEnvironment | null;

    /**
     * Required for both computer backends; computer_environment accepts only scope.
     */
    sandbox_config?: Backend.SandboxConfig;

    /**
     * Defaults to state: no computer, files scoped to a thread. sandbox uses an
     * isolated computer; computer_environment uses a workspace-managed environment.
     */
    type?: 'state' | 'sandbox' | 'computer_environment';
  }

  export namespace Backend {
    /**
     * Only for computer_environment. Omit on create to inherit the workspace default.
     * On PATCH, null inherits the default and omitting it keeps the selection. Reads
     * omit it when inheriting the workspace default.
     */
    export interface ComputerEnvironment {
      id: string;
    }

    /**
     * Required for both computer backends; computer_environment accepts only scope.
     */
    export interface SandboxConfig {
      /**
       * Time after a sandbox is stopped before it is deleted, in seconds. Omit it to use
       * the platform default. Set it to 0 to disable automatic deletion.
       */
      delete_after_stop_seconds?: number;

      /**
       * Idle timeout after which an unused sandbox is paused, in seconds.
       */
      idle_ttl_seconds?: number;

      /**
       * Sandbox policies governing tool execution.
       */
      policy_ids?: Array<string>;

      /**
       * Pinned sandbox instance the agent reuses across runs. When omitted for an
       * agent-scoped sandbox, the server provisions one before returning the agent.
       */
      sandbox_id?: string;

      /**
       * Server-generated slug used to address a provisioned agent-scoped sandbox.
       */
      sandbox_slug?: string;

      /**
       * Required for sandbox and computer_environment: thread isolates each thread;
       * agent shares one computer across threads.
       */
      scope?: 'thread' | 'agent';

      /**
       * Snapshot used when creating new sandbox-backed computers.
       */
      snapshot_id?: string;

      /**
       * Current state of a server-provisioned agent-scoped sandbox.
       */
      status?: string;
    }
  }

  export interface Display {
    icon?: string;

    icon_color?: string;
  }

  export interface Model {
    /**
     * Model id from GET /v1/fleet/models. Built-in ids are `provider:model` (e.g.
     * anthropic:claude-sonnet-4-6); workspace (custom) models use the workspace model
     * id.
     */
    id?: string;
  }

  export interface Options {
    /**
     * Whether the agent records run inputs/outputs to its tracing project.
     */
    trace_inputs_outputs?: boolean;

    /**
     * Default IANA timezone for runs that don't supply one (e.g. trigger-fired runs
     * with no browser). Interactive runs inject the live timezone per-run and override
     * this. Defaults to UTC on create when omitted.
     */
    user_timezone?: string;
  }

  export interface Owner {
    id?: string;

    name?: string;
  }

  export interface Permissions {
    /**
     * Whose credentials the agent runs with. `personal` (the default) uses the calling
     * user's own credentials; `shared` uses a fixed, shared set of credentials, so
     * every caller runs the agent as the same account.
     */
    identity?: 'personal' | 'shared';

    /**
     * Per-user access grants, applied on top of `visibility`.
     */
    shared_users?: Permissions.SharedUsers;

    /**
     * Access level every workspace member gets when `visibility` is `tenant`. `read`
     * (the default) allows viewing, `run` adds running, and `write` adds editing; each
     * level includes the ones before it.
     */
    tenant_access_level?: 'read' | 'run' | 'write';

    /**
     * Where the agent is published. `user` (the default) keeps it private to its
     * owner; `tenant` publishes it to the whole workspace, where every member gets
     * `tenant_access_level`.
     */
    visibility?: 'tenant' | 'user';
  }

  export namespace Permissions {
    /**
     * Per-user access grants, applied on top of `visibility`.
     */
    export interface SharedUsers {
      /**
       * User IDs that can view the agent.
       */
      read?: Array<string>;

      /**
       * User IDs that can view and run the agent.
       */
      run?: Array<string>;

      /**
       * Deprecated: use `write`. Accepted on input and echoed on output for backwards
       * compatibility; `update` and `write` resolve to the same users.
       */
      update?: Array<string>;

      /**
       * User IDs that can view, run, and edit the agent.
       */
      write?: Array<string>;
    }
  }

  /**
   * The tracing project the agent's runs are traced to.
   */
  export interface Tracing {
    /**
     * `dedicated` when the agent traces to its own project; `fleet` when it traces to
     * the workspace's shared `fleet` project.
     */
    mode?: 'dedicated' | 'fleet';

    /**
     * The tracing project's ID. Set only in `dedicated` mode.
     */
    project_id?: string;

    /**
     * The tracing project's name.
     */
    project_name?: string;
  }
}

export interface AgentRetrieveParams {
  /**
   * Comma-separated relations to hydrate: `owner` (resolve `owner_id` into an
   * `owner` object) and/or `files` (raw file map). Omitted by default. The legacy
   * `include_files=true` boolean is a deprecated alias for `include=files`.
   */
  include?: 'owner' | 'files';
}

export interface AgentListParams extends ItemsCursorGetPaginationParams {
  /**
   * Return only these agents (up to 100). Repeat the parameter for each id. Unless
   * `surface` or `is_archived` is also set, agents on every surface and in either
   * archive state are returned.
   */
  id?: Array<string>;

  /**
   * Scope of agents to return. `user` (default) returns owned + directly-shared.
   * `tenant` returns workspace-shared only. `workspace_admin` returns every agent in
   * the workspace and requires `workspaces:resources:read-metadata` in addition to
   * `fleet-agents:read`.
   */
  audience?: 'user' | 'tenant' | 'workspace_admin';

  /**
   * Comma-separated relations to hydrate. `owner` resolves each item's `owner_id`
   * into an `owner` object. Omitted by default to avoid overfetching. `files` is not
   * available on the list endpoint.
   */
  include?: 'owner';

  /**
   * Return only archived agents when `true`. Archived agents are excluded by
   * default.
   */
  is_archived?: boolean;

  /**
   * Case-insensitive substring filter on the agent name.
   */
  name?: string;

  /**
   * Field to sort by.
   */
  sort_by?: 'created_at' | 'updated_at' | 'name';

  /**
   * Sort direction.
   */
  sort_order?: 'asc' | 'desc';
}

export declare namespace Agents {
  export {
    type AgentRetrieveResponse as AgentRetrieveResponse,
    type AgentListResponse as AgentListResponse,
    type AgentListResponsesItemsCursorGetPagination as AgentListResponsesItemsCursorGetPagination,
    type AgentRetrieveParams as AgentRetrieveParams,
    type AgentListParams as AgentListParams,
  };
}
