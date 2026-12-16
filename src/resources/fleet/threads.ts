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

export class Threads extends APIResource {
  /**
   * Create a thread, optionally bound to an agent. Subsequent runs are started on it
   * via `POST /v1/fleet/threads/{thread_id}/runs/stream`.
   *
   * @example
   * ```ts
   * const thread = await client.fleet.threads.create();
   * ```
   */
  create(body: ThreadCreateParams, options?: RequestOptions): APIPromise<ThreadCreateResponse> {
    return this._client.post('/v1/fleet/threads', { body, ...options });
  }

  /**
   * Returns thread metadata, status, and runtime state for the given thread id. A
   * thread whose state grew past the size other endpoints will relay is still
   * returned in full, with `state_too_large` set — writes to it will fail, so treat
   * it as read-only. Past 32 MiB the state cannot be relayed at all and the request
   * returns 422. When present, `sandbox.status` reflects the sandbox's current
   * status.
   *
   * @example
   * ```ts
   * const thread = await client.fleet.threads.retrieve(
   *   'thread_id',
   * );
   * ```
   */
  retrieve(
    threadID: string,
    query: ThreadRetrieveParams | null | undefined = {},
    options?: RequestOptions,
  ): APIPromise<ThreadRetrieveResponse> {
    return this._client.get(path`/v1/fleet/threads/${threadID}`, { query, ...options });
  }

  /**
   * Updates thread fields such as title and metadata. Omitted fields are unchanged;
   * null values clear fields where supported.
   *
   * @example
   * ```ts
   * const thread = await client.fleet.threads.update(
   *   'thread_id',
   * );
   * ```
   */
  update(
    threadID: string,
    body: ThreadUpdateParams,
    options?: RequestOptions,
  ): APIPromise<ThreadUpdateResponse> {
    return this._client.patch(path`/v1/fleet/threads/${threadID}`, { body, ...options });
  }

  /**
   * Returns one page of the caller's recent non-test threads, ordered by latest
   * conversation activity. Omit `agent_id` to list across all of the caller's agents
   * (an inbox); pass it to scope to a single agent. Results are always limited to
   * threads owned by the caller. Returns a slim summary per thread without full
   * LangGraph thread state.
   *
   * Sort order is fixed to recency descending — `state_updated_at` desc nulls last,
   * then `updated_at` desc nulls last, then `created_at` desc. By default only
   * non-test threads are returned (`test_run=false`); pass `test_run=true` to list
   * test-run threads instead. Pagination is cursor-based; pass `next_cursor` from
   * the previous response to fetch the next page.
   *
   * Each thread's `title` is sourced from `metadata.thread_title` (fallback
   * `metadata.first_message_preview`) and `last_message` from
   * `metadata.last_message_preview`, both written by the agent runtime at the end of
   * each turn and lazily backfilled on thread open. Neither requires reading
   * `values`, keeping the list query cheap.
   *
   * Note: `is_pinned` is supported as a temporary filter while pinning lives in
   * metadata; it will be removed once pinning becomes a first-class field.
   *
   * @example
   * ```ts
   * // Automatically fetches more pages as needed.
   * for await (const threadListResponse of client.fleet.threads.list()) {
   *   // ...
   * }
   * ```
   */
  list(
    query: ThreadListParams | null | undefined = {},
    options?: RequestOptions,
  ): PagePromise<ThreadListResponsesItemsCursorGetPagination, ThreadListResponse> {
    return this._client.getAPIList('/v1/fleet/threads', ItemsCursorGetPagination<ThreadListResponse>, {
      query,
      ...options,
    });
  }

  /**
   * Starts or resumes the sandbox referenced by the thread and returns when it is
   * ready. The operation is idempotent. The thread must include
   * sandbox.sandbox_slug.
   *
   * @example
   * ```ts
   * const response = await client.fleet.threads.activateSandbox(
   *   '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
   * );
   * ```
   */
  activateSandbox(threadID: string, options?: RequestOptions): APIPromise<ThreadActivateSandboxResponse> {
    return this._client.post(path`/v1/fleet/threads/${threadID}/sandbox-activation`, options);
  }
}

export type ThreadListResponsesItemsCursorGetPagination = ItemsCursorGetPagination<ThreadListResponse>;

export interface ThreadCreateResponse {
  id?: string;

  agent_id?: string;

  created_at?: string;

  metadata?: { [key: string]: unknown };

  sandbox?: ThreadCreateResponse.Sandbox;

  status?: 'idle' | 'busy' | 'interrupted' | 'error';

  updated_at?: string;
}

export namespace ThreadCreateResponse {
  export interface Sandbox {
    sandbox_slug: string;

    scope: 'agent' | 'thread';

    status: 'provisioning' | 'ready' | 'failed' | 'stopped' | 'deleting';
  }
}

export interface ThreadRetrieveResponse {
  id?: string;

  agent?: ThreadRetrieveResponse.Agent;

  agent_id?: string;

  /**
   * Run configuration captured on the thread's latest checkpoint.
   */
  config?: { [key: string]: unknown };

  created_at?: string;

  /**
   * Details of the last run's failure, if any.
   */
  error?: unknown;

  /**
   * True when the thread has interrupts awaiting resolution.
   */
  has_interrupts?: boolean;

  /**
   * Pending interrupts, keyed by interrupt ID (each ID maps to an array of
   * Interrupt). Each Interrupt.value is agent-defined and polymorphic — branch on
   * its shape: the built-in agents emit InterruptToolApproval or InterruptAuth (the
   * latter may also arrive as an array), custom graphs may emit any JSON. Resume
   * with a run carrying `command.resume`. See the Interrupts section of the API
   * overview. Typed as an open object because the value shape is agent-defined.
   */
  interrupts?: { [key: string]: unknown };

  metadata?: { [key: string]: unknown };

  sandbox?: ThreadRetrieveResponse.Sandbox;

  /**
   * True when the thread's stored state exceeded the size this API relays in a
   * single response. The thread itself is still complete; other calls on it —
   * update, bulk-modify — will fail, so treat the thread as read-only.
   */
  state_too_large?: boolean;

  /**
   * When the thread's state last changed; null until the thread has run.
   */
  state_updated_at?: string;

  status?: 'idle' | 'busy' | 'interrupted' | 'error';

  thread_id?: string;

  title?: string;

  updated_at?: string;

  /**
   * Current thread state. For chat agents this holds `messages`; the agent's latest
   * reply is the last entry. Shape mirrors RunOutput.
   */
  values?: { [key: string]: unknown };
}

export namespace ThreadRetrieveResponse {
  export interface Agent {
    id?: string;

    name?: string;
  }

  export interface Sandbox {
    sandbox_slug: string;

    scope: 'agent' | 'thread';

    status: 'provisioning' | 'ready' | 'failed' | 'stopped' | 'deleting';
  }
}

export interface ThreadUpdateResponse {
  id?: string;

  agent_id?: string;

  created_at?: string;

  metadata?: ThreadUpdateResponse.Metadata;

  title?: string;

  updated_at?: string;
}

export namespace ThreadUpdateResponse {
  export interface Metadata {
    /**
     * Whether the thread is pinned.
     */
    is_pinned?: boolean;

    /**
     * Whether the thread is a test run.
     */
    is_test_run?: boolean;

    /**
     * Whether the thread has been read.
     */
    read_status?: boolean;

    /**
     * When the thread's sandbox was last recreated.
     */
    sandbox_recreated_at?: string;
  }
}

export interface ThreadListResponse {
  id?: string;

  agent?: ThreadListResponse.Agent;

  agent_id?: string;

  created_at?: string;

  /**
   * True when the thread has interrupts awaiting resolution.
   */
  has_interrupts?: boolean;

  /**
   * Most recent AI message preview, sourced from metadata.last_message_preview
   * (written by ThreadMetadataMiddleware at the end of each turn). Nil when no
   * preview has been written yet.
   */
  last_message?: ThreadListResponse.LastMessage;

  metadata?: { [key: string]: unknown };

  state_updated_at?: string;

  status?: 'idle' | 'busy' | 'interrupted' | 'error';

  title?: string;

  updated_at?: string;
}

export namespace ThreadListResponse {
  export interface Agent {
    id?: string;

    name?: string;
  }

  /**
   * Most recent AI message preview, sourced from metadata.last_message_preview
   * (written by ThreadMetadataMiddleware at the end of each turn). Nil when no
   * preview has been written yet.
   */
  export interface LastMessage {
    content?: string;

    type?: 'human' | 'ai' | 'system' | 'tool';
  }
}

export interface ThreadActivateSandboxResponse {
  sandbox_slug: string;

  scope: 'agent' | 'thread';

  status: 'provisioning' | 'ready' | 'failed' | 'stopped' | 'deleting';
}

export interface ThreadCreateParams {
  agent_id?: string;

  /**
   * How to handle a thread_id that already exists: "raise" returns an error,
   * "do_nothing" returns the existing thread.
   */
  if_exists?: 'do_nothing' | 'raise';

  metadata?: { [key: string]: unknown };

  options?: ThreadCreateParams.Options;

  thread_id?: string;
}

export namespace ThreadCreateParams {
  export interface Options {
    /**
     * ShouldProvisionSandbox overrides whether to provision a sandbox. When omitted,
     * provisioning follows the assistant configuration.
     */
    should_provision_sandbox?: boolean;

    /**
     * TestRun marks the thread as a test run; filtered out of usage and analytics.
     */
    test_run?: boolean;
  }
}

export interface ThreadRetrieveParams {
  /**
   * Relations to include. `agent` adds the current agent id and name.
   */
  include?: Array<'agent'>;

  /**
   * State keys to keep in `values`, each as `values.<key>`, such as `values.files`.
   * Other fields are always returned, and keys the state lacks are left out. Omit to
   * return the whole state.
   */
  select?: Array<string>;
}

export interface ThreadUpdateParams {
  metadata?: ThreadUpdateParams.Metadata;

  /**
   * New thread title. Send null to clear it.
   */
  title?: string;
}

export namespace ThreadUpdateParams {
  export interface Metadata {
    /**
     * Whether the thread is pinned.
     */
    is_pinned?: boolean;

    /**
     * Whether the thread is a test run.
     */
    is_test_run?: boolean;

    /**
     * Whether the thread has been read.
     */
    read_status?: boolean;

    /**
     * When the thread's sandbox was last recreated.
     */
    sandbox_recreated_at?: string;
  }
}

export interface ThreadListParams extends ItemsCursorGetPaginationParams {
  /**
   * Agent UUID. Omit to list the caller's threads across all their agents.
   */
  agent_id?: string;

  /**
   * Comma-separated relations to include. `agent` adds the current agent id and
   * name. `last_message` is deprecated and accepted for backward compatibility;
   * last_message is always returned when available.
   */
  include?: Array<'agent' | 'last_message'>;

  /**
   * Filter by pinned state. Temporary; will be removed once pinning is first-class.
   */
  is_pinned?: boolean;

  /**
   * Filter to a single thread status.
   */
  status?: 'idle' | 'busy' | 'interrupted' | 'error';

  /**
   * Return test-run threads instead of non-test threads. Default false.
   */
  test_run?: boolean;
}

export declare namespace Threads {
  export {
    type ThreadCreateResponse as ThreadCreateResponse,
    type ThreadRetrieveResponse as ThreadRetrieveResponse,
    type ThreadUpdateResponse as ThreadUpdateResponse,
    type ThreadListResponse as ThreadListResponse,
    type ThreadActivateSandboxResponse as ThreadActivateSandboxResponse,
    type ThreadListResponsesItemsCursorGetPagination as ThreadListResponsesItemsCursorGetPagination,
    type ThreadCreateParams as ThreadCreateParams,
    type ThreadRetrieveParams as ThreadRetrieveParams,
    type ThreadUpdateParams as ThreadUpdateParams,
    type ThreadListParams as ThreadListParams,
  };
}
