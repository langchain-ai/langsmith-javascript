// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../../core/resource';
import { APIPromise } from '../../core/api-promise';
import { RequestOptions } from '../../internal/request-options';
import { path } from '../../internal/utils/path';

export class NetworkLogs extends APIResource {
  /**
   * Beta: these log reads may change in incompatible ways before general
   * availability. Return retained metadata for one network activity. Readable while
   * the sandbox is stopped. Only retained traffic metadata is returned, not request
   * or response bodies, headers, URL paths, or query strings. Capture may be
   * incomplete; an empty result does not prove that no traffic occurred. Access
   * requires the sandbox creator or sandboxes:exec.
   */
  retrieve(
    activityID: string,
    params: NetworkLogRetrieveParams,
    options?: RequestOptions,
  ): APIPromise<NetworkActivity> {
    const { sandbox_id } = params;
    return this._client.get(path`/api/v2/sandboxes/${sandbox_id}/network-logs/${activityID}`, options);
  }

  /**
   * GET with body payload — no resources created. Returns the network activities
   * matching the query passed as the request payload. Beta: these log reads may
   * change in incompatible ways before general availability. Search retained network
   * metadata using bounded structured filters and a snapshot cursor, newest first by
   * start. Even a short or empty page may return next_cursor; continue until
   * next_cursor is null. Every response carries a tail_cursor; a request with since
   * set to it returns the activities that started or changed since, with
   * tail_overflow when more changed than page_size; reload the first page when
   * tail_overflow is true. Readable while the sandbox is stopped. Only retained
   * traffic metadata is returned, not request or response bodies, headers, URL
   * paths, or query strings. Capture may be incomplete; an empty result does not
   * prove that no traffic occurred. Access requires the sandbox creator or
   * sandboxes:exec.
   */
  query(
    sandboxID: string,
    body: NetworkLogQueryParams,
    options?: RequestOptions,
  ): APIPromise<NetworkLogQueryResponse> {
    return this._client.post(path`/api/v2/sandboxes/${sandboxID}/network-logs/query`, { body, ...options });
  }
}

export interface NetworkActivity {
  activity_id?: string;

  activity_version?: number;

  aggregation_count?: number;

  aggregation_unit?: string;

  auth_verdict?: string;

  byte_scope?: string;

  bytes_received?: number;

  bytes_sent?: number;

  decisions?: Array<NetworkActivity.Decision>;

  destination_host?: string;

  destination_ip?: string;

  destination_port?: number;

  direction?: string;

  dns_query_type?: number;

  dns_response_code?: number;

  ended_at?: string;

  event_id?: string;

  failure_reason?: string;

  guest_reported?: boolean;

  http_status?: number;

  method?: string;

  observed_at?: string;

  outcome?: string;

  parent_activity_id?: string;

  policy_verdict?: string;

  producer_id?: string;

  producer_sequence?: number;

  protocol?: string;

  response_origin?: string;

  service_port?: number;

  source?: string;

  sources?: Array<string>;

  started_at?: string;

  visibility?: string;
}

export namespace NetworkActivity {
  export interface Decision {
    layer?: string;

    reason?: string;

    revision?: string;

    verdict?: string;
  }
}

export interface NetworkLogQueryResponse {
  coverage?: NetworkLogQueryResponse.Coverage;

  items?: Array<NetworkActivity>;

  next_cursor?: string | null;

  snapshot_at?: string;

  tail_cursor?: string;

  tail_overflow?: boolean;
}

export namespace NetworkLogQueryResponse {
  export interface Coverage {
    /**
     * This is persisted loss disposition only, not every missing observation.
     */
    acknowledged_dropped?: string;

    reason?: string;

    /**
     * Registration does not establish that a source is healthy or complete.
     */
    registered_sources?: Array<string>;

    retention_truncated?: boolean;

    state?: string;
  }
}

export interface NetworkLogRetrieveParams {
  /**
   * Sandbox ID or name
   */
  sandbox_id: string;
}

export interface NetworkLogQueryParams {
  auth_verdicts?: Array<string>;

  cursor?: string;

  destination?: string;

  destination_ports?: Array<number>;

  directions?: Array<string>;

  from?: string;

  http_statuses?: Array<number>;

  methods?: Array<string>;

  outcomes?: Array<string>;

  /**
   * Maximum activities per page.
   */
  page_size?: number;

  parent_activity_id?: string;

  policy_verdicts?: Array<string>;

  protocols?: Array<string>;

  search?: string;

  service_ports?: Array<number>;

  since?: string;

  sources?: Array<string>;

  to?: string;

  visibility?: Array<string>;
}

export declare namespace NetworkLogs {
  export {
    type NetworkActivity as NetworkActivity,
    type NetworkLogQueryResponse as NetworkLogQueryResponse,
    type NetworkLogRetrieveParams as NetworkLogRetrieveParams,
    type NetworkLogQueryParams as NetworkLogQueryParams,
  };
}
