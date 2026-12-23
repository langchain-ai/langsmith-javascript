// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../core/resource';
import { APIPromise } from '../core/api-promise';
import {
  ItemsCursorGetPagination,
  type ItemsCursorGetPaginationParams,
  PagePromise,
} from '../core/pagination';
import { buildHeaders } from '../internal/headers';
import { RequestOptions } from '../internal/request-options';
import { path } from '../internal/utils/path';

export class TracingViews extends APIResource {
  /**
   * Creates a tracing custom view in the workspace or in the agent selected by
   * agent_id. The request contains the editable component and the JavaScript
   * compiled for the selected runtime.
   */
  create(body: TracingViewCreateParams, options?: RequestOptions): APIPromise<TracingView> {
    return this._client.post('/api/v1/platform/tracing-views', { body, ...options });
  }

  /**
   * Gets a saved workspace or agent view by ID.
   */
  retrieve(viewID: string, options?: RequestOptions): APIPromise<TracingView> {
    return this._client.get(path`/api/v1/platform/tracing-views/${viewID}`, options);
  }

  /**
   * Updates a tracing custom view in the workspace or agent that owns it. Omitted
   * fields keep their current values. When editing the component, send the new
   * source and its compiled JavaScript together.
   */
  update(viewID: string, body: TracingViewUpdateParams, options?: RequestOptions): APIPromise<TracingView> {
    return this._client.patch(path`/api/v1/platform/tracing-views/${viewID}`, { body, ...options });
  }

  /**
   * Lists workspace tracing views. With agent_id, includes views owned by that agent
   * and workspace views the caller can read.
   */
  list(
    query: TracingViewListParams | null | undefined = {},
    options?: RequestOptions,
  ): PagePromise<TracingViewsItemsCursorGetPagination, TracingView> {
    return this._client.getAPIList('/api/v1/platform/tracing-views', ItemsCursorGetPagination<TracingView>, {
      query,
      ...options,
    });
  }

  /**
   * Deletes a tracing custom view from the workspace or agent that owns it.
   */
  delete(viewID: string, options?: RequestOptions): APIPromise<void> {
    return this._client.delete(path`/api/v1/platform/tracing-views/${viewID}`, {
      ...options,
      headers: buildHeaders([{ Accept: '*/*' }, options?.headers]),
    });
  }
}

export type TracingViewsItemsCursorGetPagination = ItemsCursorGetPagination<TracingView>;

export interface TracingView {
  id: string;

  /**
   * Owning agent ID. Null for workspace views.
   */
  agent_id: string | null;

  compiled: string;

  created_at: string;

  name: string;

  runtime_version: number;

  source: string;

  updated_at: string;
}

export interface TracingViewCreateParams {
  /**
   * CommonJS JavaScript produced by the custom view compiler.
   */
  compiled: string;

  /**
   * Display name for the view.
   */
  name: string;

  /**
   * Editable JSX or TSX component source.
   */
  source: string;

  /**
   * Owning agent ID. Omit to create a workspace view.
   */
  agent_id?: string;

  /**
   * Sandbox runtime version. Use 1 for Preact or 2 for React with Macaw. Defaults
   * to 1.
   */
  runtime_version?: number;
}

export interface TracingViewUpdateParams {
  /**
   * CommonJS JavaScript produced by the custom view compiler.
   */
  compiled?: string;

  /**
   * Display name for the view.
   */
  name?: string;

  /**
   * Sandbox runtime version. Use 1 for Preact or 2 for React with Macaw. Send
   * compiled JavaScript when changing the runtime.
   */
  runtime_version?: number;

  /**
   * Editable JSX or TSX component source.
   */
  source?: string;
}

export interface TracingViewListParams extends ItemsCursorGetPaginationParams {
  /**
   * Agent ID. Omit to use the workspace.
   */
  agent_id?: string;
}

export declare namespace TracingViews {
  export {
    type TracingView as TracingView,
    type TracingViewsItemsCursorGetPagination as TracingViewsItemsCursorGetPagination,
    type TracingViewCreateParams as TracingViewCreateParams,
    type TracingViewUpdateParams as TracingViewUpdateParams,
    type TracingViewListParams as TracingViewListParams,
  };
}
