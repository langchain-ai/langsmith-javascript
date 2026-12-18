// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../../core/resource';
import {
  ItemsCursorGetPagination,
  type ItemsCursorGetPaginationParams,
  PagePromise,
} from '../../core/pagination';
import { RequestOptions } from '../../internal/request-options';
import { path } from '../../internal/utils/path';

export class Views extends APIResource {
  /**
   * Lists a project's saved views, newest first, a page at a time. Pass next_cursor
   * from a response as cursor to get the next page; it is null on the last page.
   * Returns 404 if the project is not in the workspace. Requires projects:read on
   * the project.
   */
  list(
    sessionID: string,
    query: ViewListParams | null | undefined = {},
    options?: RequestOptions,
  ): PagePromise<FilterViewsItemsCursorGetPagination, FilterView> {
    return this._client.getAPIList(
      path`/api/v2/sessions/${sessionID}/views`,
      ItemsCursorGetPagination<FilterView>,
      { query, ...options },
    );
  }
}

export type FilterViewsItemsCursorGetPagination = ItemsCursorGetPagination<FilterView>;

export interface FilterView {
  id: string;

  created_at: string;

  display_name: string;

  updated_at: string;

  description?: string | null;

  duration?: string | null;

  end_time?: string | null;

  filter_string?: string | null;

  session_id?: string | null;

  start_time?: string | null;

  syntax_version?: number;

  thread_filter_string?: string | null;

  trace_filter_string?: string | null;

  tree_filter_string?: string | null;

  type?: 'runs' | 'threads' | 'single_run';
}

export interface ViewListParams extends ItemsCursorGetPaginationParams {
  /**
   * Only views of this type: runs, threads or single_run. All types when omitted.
   */
  type?: 'runs' | 'threads' | 'single_run';
}

export declare namespace Views {
  export {
    type FilterView as FilterView,
    type FilterViewsItemsCursorGetPagination as FilterViewsItemsCursorGetPagination,
    type ViewListParams as ViewListParams,
  };
}
