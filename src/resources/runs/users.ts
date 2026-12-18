// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../../core/resource';
import { APIPromise } from '../../core/api-promise';
import { RequestOptions } from '../../internal/request-options';

export class Users extends APIResource {
  /**
   * GET with body payload — no resources created. Returns users ordered by their
   * most recent matching finished root run, with cursor pagination. Costs and token
   * usage aggregate the window's runs that carry the user's metadata.user_id. The
   * activity window defaults to seven days and must not exceed 31 days. Continuation
   * keeps a fixed activity window but does not provide a snapshot; concurrent
   * activity changes can cause skipped or repeated users. Users whose statistics are
   * not yet available have stats_status=pending and null trace_count and
   * error_count. Query again with the same project_id, filters, min_start_time and
   * max_start_time (set max_start_time explicitly, because it otherwise defaults to
   * the current time) to retrieve statistics; stats_status=ready means statistics
   * were returned, but they may still lag recent activity. Other unavailable metrics
   * are omitted. Backend query failures still return an error.
   *
   * @example
   * ```ts
   * const response = await client.runs.users.query({
   *   project_id: '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
   * });
   * ```
   */
  query(body: UserQueryParams, options?: RequestOptions): APIPromise<UserQueryResponse> {
    return this._client.post('/api/v2/runs/users/query', { body, ...options });
  }
}

export interface UserQueryResponse {
  /**
   * IsPartial is true when discovery reaches its work limit before filling the
   * requested page. A full page can have is_partial=false and a non-null
   * next_cursor. Always use next_cursor to determine whether to continue, including
   * after an empty partial page. Available statistics for returned users cover the
   * entire requested window. Missing statistics are indicated by each user's
   * stats_status, not is_partial.
   */
  is_partial: boolean;

  /**
   * Users on this page, most recently active first.
   */
  items: Array<UserQueryResponse.Item>;

  /**
   * Cursor for the next page, or null when there are no more users.
   */
  next_cursor: string | null;
}

export namespace UserQueryResponse {
  export interface Item {
    /**
     * Number of finished root runs that failed. Null while statistics are pending, or
     * when no error rate is available.
     */
    error_count: number | null;

    /**
     * Latest start time among matching root runs.
     */
    last_seen: string;

    /**
     * Whether statistics were returned: pending when none are available yet, or ready
     * when they were returned. Ready statistics may still lag recent activity. Query
     * again with the same activity window and filters to retrieve statistics that were
     * pending.
     */
    stats_status: 'pending' | 'ready';

    /**
     * Number of finished root runs; runs that have not finished are not counted. Null
     * while statistics are pending.
     */
    trace_count: number | null;

    /**
     * Application-defined user identity from a root run's metadata.user_id, returned
     * as a string. Values need not be UUIDs.
     */
    user_id: string;

    /**
     * Fraction of finished root runs that failed, from 0 to 1. Omitted while
     * statistics are pending or when the user has no finished root runs.
     */
    error_rate?: number;

    /**
     * Median latency of the user's root runs, in seconds. Omitted while statistics are
     * pending or when unavailable.
     */
    latency_p50_seconds?: number;

    /**
     * 99th percentile latency of the user's root runs, in seconds. Omitted while
     * statistics are pending or when unavailable.
     */
    latency_p99_seconds?: number;

    /**
     * Total cost in US dollars of the same runs as total_tokens. Omitted while
     * statistics are pending or when unavailable.
     */
    total_cost?: number;

    /**
     * Total tokens of the window's runs that carry this user's metadata.user_id. That
     * is not the total for the user's traces: a run tagged with a different user is
     * not counted here, and an untagged run counts for no user at all. Omitted while
     * statistics are pending.
     */
    total_tokens?: number;
  }
}

export interface UserQueryParams {
  /**
   * ID of the tracing project whose users to query.
   */
  project_id: string;

  /**
   * Opaque cursor from a previous response's next_cursor; omit for the first page.
   * The activity window stays fixed, but activity that changes between pages can
   * cause skipped or repeated users. Maximum encoded length is 65536 bytes.
   */
  cursor?: string;

  /**
   * LangSmith filter expression evaluated against each finished root run; only
   * matching root runs count toward a user, and users with no matching root run are
   * not returned. For example: status:error. See
   * https://docs.langchain.com/langsmith/filter-traces#query-syntax for syntax.
   */
  filter?: string;

  /**
   * Exclusive upper bound on root run start time, in RFC 3339 format. Defaults to
   * the current time on the first page; continuation pages keep the original window.
   */
  max_start_time?: string;

  /**
   * Inclusive lower bound on root run start time, in RFC 3339 format. Defaults to
   * seven days before max_start_time. The window must not exceed 31 days.
   */
  min_start_time?: string;

  /**
   * Number of users per page, from 1 to 100. Defaults to 20. Changing it between
   * pages keeps the cursor's position and activity window.
   */
  page_size?: number;

  /**
   * Milliseconds to wait for user statistics, from 1 to 60000. When the limit
   * passes, users are returned with stats_status=pending and null statistics. To get
   * them, query again with the same project_id, filters, min_start_time and
   * max_start_time; set max_start_time explicitly, because it otherwise defaults to
   * the current time and the window moves. Omit to wait for statistics until the
   * request deadline.
   */
  stats_wait_ms?: number;

  /**
   * LangSmith filter expression that restricts the traces used to find users and
   * compute their statistics. Project and trace access restrictions always apply.
   */
  trace_filter?: string;
}

export declare namespace Users {
  export { type UserQueryResponse as UserQueryResponse, type UserQueryParams as UserQueryParams };
}
