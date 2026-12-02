// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../../core/resource';
import { APIPromise } from '../../core/api-promise';
import { RequestOptions } from '../../internal/request-options';
import { path } from '../../internal/utils/path';

export class CommandHistoryResource extends APIResource {
  /**
   * Beta: these log reads may change in incompatible ways before general
   * availability. Return metadata for one retained Execute API command. History
   * remains readable while the sandbox is stopped. Access requires the sandbox
   * creator or sandboxes:exec. Capture and retention may be incomplete; UNKNOWN
   * status has no known exit result.
   */
  retrieve(
    commandID: string,
    params: CommandHistoryRetrieveParams,
    options?: RequestOptions,
  ): APIPromise<CommandHistory> {
    const { sandbox_id } = params;
    return this._client.get(path`/api/v2/sandboxes/${sandbox_id}/commands/${commandID}`, options);
  }

  /**
   * GET with body payload — no resources created. Returns the commands matching the
   * query passed as the request payload: retained Execute API commands, newest
   * first. Beta: these log reads may change in incompatible ways before general
   * availability. A cursor continues the first page's listing; even a short or empty
   * page may return next_cursor. Continue until next_cursor is null. cursor and
   * since are mutually exclusive. Every response carries a tail_cursor; a request
   * with since set to it returns the commands that started or changed since, with
   * tail_overflow when more changed than page_size; reload the first page when
   * tail_overflow is true. History remains readable while the sandbox is stopped.
   * Access requires the sandbox creator or sandboxes:exec. Capture and retention may
   * be incomplete; UNKNOWN status has no known exit result.
   */
  query(
    sandboxID: string,
    body: CommandHistoryQueryParams,
    options?: RequestOptions,
  ): APIPromise<CommandHistoryQueryResponse> {
    return this._client.post(path`/api/v2/sandboxes/${sandboxID}/commands/query`, { body, ...options });
  }

  /**
   * Beta: these log reads may change in incompatible ways before general
   * availability. Return retained stdout and stderr with timing spans, continuing
   * from an opaque byte-position cursor. Each stream's data is base64-encoded
   * arbitrary bytes; offsets and sizes refer to decoded bytes. Events describe spans
   * within those bytes, with optional observation timestamps in Unix microseconds. A
   * truncated stream may skip bytes. is_eof describes the current captured output,
   * not command completion; more output may arrive later. Output remains readable
   * while the sandbox is stopped. Access requires the sandbox creator or
   * sandboxes:exec.
   */
  retrieveOutput(
    commandID: string,
    params: CommandHistoryRetrieveOutputParams,
    options?: RequestOptions,
  ): APIPromise<CommandHistoryRetrieveOutputResponse> {
    const { sandbox_id, ...query } = params;
    return this._client.get(path`/api/v2/sandboxes/${sandbox_id}/commands/${commandID}/output`, {
      query,
      ...options,
    });
  }
}

export interface CommandHistory {
  id?: string;

  command?: string;

  duration_ms?: number;

  exit_code?: number;

  finished_at?: string;

  is_command_truncated?: boolean;

  is_pty?: boolean;

  match_sources?: Array<'COMMAND' | 'STDOUT' | 'STDERR'>;

  output_capture?: 'NOT_CAPTURED' | 'PARTIAL' | 'COMPLETE';

  started_at?: string;

  status?: 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'UNKNOWN';

  stderr_size_bytes?: number;

  stderr_truncated_bytes?: number;

  stdout_size_bytes?: number;

  stdout_truncated_bytes?: number;

  transport?: 'HTTP' | 'SSE' | 'WEBSOCKET';
}

export interface CommandHistoryQueryResponse {
  items?: Array<CommandHistory>;

  next_cursor?: string | null;

  tail_cursor?: string;

  tail_overflow?: boolean;
}

export interface CommandHistoryRetrieveOutputResponse {
  command_id?: string;

  cursor?: string;

  stderr?: CommandHistoryRetrieveOutputResponse.Stderr;

  stdout?: CommandHistoryRetrieveOutputResponse.Stdout;
}

export namespace CommandHistoryRetrieveOutputResponse {
  export interface Stderr {
    data?: string;

    data_offset_bytes?: number;

    events?: Array<Stderr.Event>;

    is_eof?: boolean;

    is_truncated?: boolean;

    next_offset_bytes?: number;

    requested_offset_bytes?: number;

    total_size_bytes?: number;
  }

  export namespace Stderr {
    export interface Event {
      data_offset_bytes?: number;

      size_bytes?: number;

      stream?: 'STDOUT' | 'STDERR';

      timestamp_micros?: number;
    }
  }

  export interface Stdout {
    data?: string;

    data_offset_bytes?: number;

    events?: Array<Stdout.Event>;

    is_eof?: boolean;

    is_truncated?: boolean;

    next_offset_bytes?: number;

    requested_offset_bytes?: number;

    total_size_bytes?: number;
  }

  export namespace Stdout {
    export interface Event {
      data_offset_bytes?: number;

      size_bytes?: number;

      stream?: 'STDOUT' | 'STDERR';

      timestamp_micros?: number;
    }
  }
}

export interface CommandHistoryRetrieveParams {
  /**
   * Sandbox ID or name
   */
  sandbox_id: string;
}

export interface CommandHistoryQueryParams {
  cursor?: string;

  filters?: CommandHistoryQueryParams.Filters;

  /**
   * Maximum commands per page.
   */
  page_size?: number;

  since?: string;
}

export namespace CommandHistoryQueryParams {
  export interface Filters {
    search_contains?: string;

    started_after?: string;

    started_before?: string;

    status?: Array<'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'UNKNOWN'>;

    transport?: Array<'HTTP' | 'SSE' | 'WEBSOCKET'>;
  }
}

export interface CommandHistoryRetrieveOutputParams {
  /**
   * Path param: Sandbox ID or name
   */
  sandbox_id: string;

  /**
   * Query param: Output continuation cursor; omit to start at the beginning
   */
  cursor?: string;

  /**
   * Query param: Maximum bytes returned per stream
   */
  max_bytes_per_stream?: number;

  /**
   * Query param: Maximum timing spans per stream
   */
  max_events_per_stream?: number;
}

export declare namespace CommandHistoryResource {
  export {
    type CommandHistory as CommandHistory,
    type CommandHistoryQueryResponse as CommandHistoryQueryResponse,
    type CommandHistoryRetrieveOutputResponse as CommandHistoryRetrieveOutputResponse,
    type CommandHistoryRetrieveParams as CommandHistoryRetrieveParams,
    type CommandHistoryQueryParams as CommandHistoryQueryParams,
    type CommandHistoryRetrieveOutputParams as CommandHistoryRetrieveOutputParams,
  };
}
