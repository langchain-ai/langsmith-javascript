// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../../core/resource';
import * as ItemsAPI from './items';
import { APIPromise } from '../../core/api-promise';
import {
  ItemsBidirectionalCursorGetPagination,
  type ItemsBidirectionalCursorGetPaginationParams,
  PagePromise,
} from '../../core/pagination';
import { buildHeaders } from '../../internal/headers';
import { RequestOptions } from '../../internal/request-options';
import { path } from '../../internal/utils/path';

export class Items extends APIResource {
  /**
   * Add RUN or THREAD items to a single annotation queue. RUN items require run_id
   * unless they are created from a suggested example. THREAD items require thread_id
   * and project_id.
   */
  create(
    queueID: string,
    params: ItemCreateParams,
    options?: RequestOptions,
  ): APIPromise<ItemCreateResponse> {
    const { extend_trace_retention, ...body } = params;
    return this._client.post(path`/api/v1/platform/annotation-queues/${queueID}/items`, {
      query: { extend_trace_retention },
      body,
      ...options,
    });
  }

  /**
   * Partially update mutable timestamps (added_at, last_reviewed_time) for a RUN or
   * THREAD annotation queue item. Omit a field, or pass JSON null, to leave it
   * unchanged.
   */
  update(itemID: string, params: ItemUpdateParams, options?: RequestOptions): APIPromise<ItemUpdateResponse> {
    const { queue_id, ...body } = params;
    return this._client.patch(path`/api/v1/platform/annotation-queues/${queue_id}/items/${itemID}`, {
      body,
      ...options,
    });
  }

  /**
   * List RUN and THREAD items in a single annotation queue for one review status
   * section, with opaque cursor pagination. Optional item_type=RUN|THREAD filters
   * the page. Optional min_start_time/max_start_time bound the item's trace start
   * time; items with no start time are excluded when either bound is set.
   * direction=backward returns the page before the supplied cursor, or the last page
   * of the list when no cursor is given. Items in a page are always in list order;
   * use previous_cursor to keep going backward. next_cursor marks the end of the
   * page; pass it with direction=forward to get the page after it. SDK auto-paging
   * sends next_cursor with your original direction, so to page backward, call list
   * once per page and pass previous_cursor. open, waiting_on_others and
   * needs_my_review list oldest first; needs_others_review and archived list newest
   * first, so their last page holds the oldest items. The response contains item
   * metadata only, not expanded run or thread payloads. status=open returns every
   * open item in the queue, oldest first, whoever it waits on.
   * status=waiting_on_others returns the active items outside the caller's
   * needs_my_review, oldest first, including items dealt only to other reviewers.
   * status=archived returns items whose queue review requirements have been
   * satisfied, not merely items the caller personally marked completed.
   */
  list(
    queueID: string,
    query: ItemListParams,
    options?: RequestOptions,
  ): PagePromise<ItemListResponsesItemsBidirectionalCursorGetPagination, ItemListResponse> {
    return this._client.getAPIList(
      path`/api/v1/platform/annotation-queues/${queueID}/items`,
      ItemsBidirectionalCursorGetPagination<ItemListResponse>,
      { query, ...options },
    );
  }

  /**
   * Remove the final for one rubric key. The key's answer goes back to the
   * reviewers' majority, or null when they disagreed. Clearing a key that has no
   * final succeeds. Also deletes the item's {key}.final feedback.
   */
  clearFinal(key: string, params: ItemClearFinalParams, options?: RequestOptions): APIPromise<void> {
    const { queue_id, item_id } = params;
    return this._client.delete(
      path`/api/v1/platform/annotation-queues/${queue_id}/items/${item_id}/finals/${key}`,
      { ...options, headers: buildHeaders([{ Accept: '*/*' }, options?.headers]) },
    );
  }

  /**
   * Log the caller's reviewer status for a RUN or THREAD annotation queue item. A
   * null status re-shows the item for this reviewer. `is_archived` in the response
   * is true when this status closed the item. Service accounts are not reviewers. A
   * service account's `completed` closes the item only in a queue with 1 review per
   * item and no assigned reviewers. In every other queue, only people's completions
   * count, and a service account's `completed` returns 409 and records nothing.
   */
  createStatus(
    queueItemID: string,
    body: ItemCreateStatusParams,
    options?: RequestOptions,
  ): APIPromise<ItemCreateStatusResponse> {
    return this._client.post(path`/api/v1/platform/annotation-queues/items/${queueItemID}/status`, {
      body,
      ...options,
    });
  }

  /**
   * Remove RUN or THREAD items from a single annotation queue by item ID, or remove
   * RUN items by run ID. Provide item_ids or run_ids, not both. Both active and
   * completed items can be removed. With run_ids, every item of each run is removed.
   */
  deleteAll(
    queueID: string,
    body: ItemDeleteAllParams,
    options?: RequestOptions,
  ): APIPromise<ItemDeleteAllResponse> {
    return this._client.post(path`/api/v1/platform/annotation-queues/${queueID}/items/delete`, {
      body,
      ...options,
    });
  }

  /**
   * Returns the number of annotation queue items in one status bucket. The two time
   * windows are independent: start_time/end_time bound when an item was archived,
   * min_start_time/max_start_time bound when its trace ran. Items with no trace
   * start time are excluded when either of the latter is set.
   */
  retrieveCount(
    queueID: string,
    query: ItemRetrieveCountParams,
    options?: RequestOptions,
  ): APIPromise<ItemRetrieveCountResponse> {
    return this._client.get(path`/api/v1/platform/annotation-queues/${queueID}/items/count`, {
      query,
      ...options,
    });
  }

  /**
   * Resolve a RUN or THREAD item to its current review section and zero-based
   * position for deep linking. An active item outside the caller's needs_my_review
   * and needs_others_review, such as one dealt only to other reviewers, resolves to
   * waiting_on_others. The returned cursor counts RUN and THREAD items together, so
   * it is only valid for a list request with no item_type or start-time filter.
   */
  retrievePlacement(
    itemID: string,
    params: ItemRetrievePlacementParams,
    options?: RequestOptions,
  ): APIPromise<ItemRetrievePlacementResponse> {
    const { queue_id } = params;
    return this._client.get(
      path`/api/v1/platform/annotation-queues/${queue_id}/items/${itemID}/placement`,
      options,
    );
  }

  /**
   * For each rubric key: whether the reviewers agreed, the final if one is set, and
   * each reviewer's answer. Reviewers are listed in the order they completed the
   * item. Their name and email are empty when the caller cannot see other workspace
   * members. Returns 404 unless the item is completed.
   */
  retrieveReviews(
    itemID: string,
    params: ItemRetrieveReviewsParams,
    options?: RequestOptions,
  ): APIPromise<ItemRetrieveReviewsResponse> {
    const { queue_id } = params;
    return this._client.get(
      path`/api/v1/platform/annotation-queues/${queue_id}/items/${itemID}/reviews`,
      options,
    );
  }

  /**
   * Set the answer downstream uses for one rubric key when the item's reviewers
   * disagreed. A key that already has a final can be changed even after reviewers
   * come to agree. Multi-select keys take a list of category labels in values.
   * final_set_by is empty for API key callers. The final is also saved as feedback
   * with the key {key}.final, on the item's run or its thread's latest run.
   */
  setFinal(
    key: string,
    params: ItemSetFinalParams,
    options?: RequestOptions,
  ): APIPromise<ItemSetFinalResponse> {
    const { queue_id, item_id, ...body } = params;
    return this._client.put(
      path`/api/v1/platform/annotation-queues/${queue_id}/items/${item_id}/finals/${key}`,
      { body, ...options },
    );
  }

  /**
   * Replace your own answer on one rubric key and update the item's agreement. Only
   * a reviewer who completed the item can edit their answer. Multi-select keys take
   * a list of category labels in values; free-text keys take text in value. An empty
   * body clears your answer.
   */
  setReview(
    key: string,
    params: ItemSetReviewParams,
    options?: RequestOptions,
  ): APIPromise<AnnotationQueueItemKeyReviews> {
    const { queue_id, item_id, ...body } = params;
    return this._client.put(
      path`/api/v1/platform/annotation-queues/${queue_id}/items/${item_id}/reviews/${key}`,
      { body, ...options },
    );
  }
}

export type ItemListResponsesItemsBidirectionalCursorGetPagination =
  ItemsBidirectionalCursorGetPagination<ItemListResponse>;

export type AnnotationQueueItemAgreementState = 'agreed' | 'disagreed' | 'none';

export interface AnnotationQueueItemAnswer {
  score?: number;

  scores?: Array<number>;

  value?: string;

  values?: Array<string>;
}

export interface AnnotationQueueItemKeyReviews {
  answer?: AnnotationQueueItemAnswer;

  final?: AnnotationQueueItemAnswer;

  final_set_at?: string;

  final_set_by?: string;

  has_final?: boolean;

  key?: string;

  reviews?: Array<AnnotationQueueItemKeyReviews.Review>;

  state?: AnnotationQueueItemAgreementState;
}

export namespace AnnotationQueueItemKeyReviews {
  export interface Review {
    answer?: ItemsAPI.AnnotationQueueItemAnswer;

    ls_user_id?: string;
  }
}

export interface ItemCreateResponse {
  items?: Array<ItemCreateResponse.Item>;
}

export namespace ItemCreateResponse {
  export interface Item {
    id?: string;

    added_at?: string;

    item_type?: 'RUN' | 'THREAD';

    /**
     * LastReviewedTime is always present on the wire (null until reviewed).
     */
    last_reviewed_time?: string;

    project_id?: string;

    queue_id?: string;

    run_id?: string;

    source_proposed_example_id?: string;

    source_rule_id?: string;

    source_type?: 'RULE' | 'UI' | 'API' | 'BULK_ADD' | 'FLAG_ISSUE' | null;

    start_time?: string;

    thread_id?: string;
  }
}

export interface ItemUpdateResponse {
  id?: string;

  added_at?: string;

  item_type?: 'RUN' | 'THREAD';

  /**
   * LastReviewedTime is always present on the wire (null until reviewed).
   */
  last_reviewed_time?: string;

  project_id?: string;

  queue_id?: string;

  run_id?: string;

  source_proposed_example_id?: string;

  source_rule_id?: string;

  source_type?: 'RULE' | 'UI' | 'API' | 'BULK_ADD' | 'FLAG_ISSUE' | null;

  start_time?: string;

  thread_id?: string;
}

export interface ItemListResponse {
  id?: string;

  added_at?: string;

  /**
   * Whether the item's reviewers agreed across its rubric keys.
   */
  agreement_state?: AnnotationQueueItemAgreementState;

  assigned_to?: Array<string>;

  completed_by?: Array<string>;

  effective_added_at?: string;

  /**
   * True while a key the reviewers disagreed on has no final answer.
   */
  has_unresolved_keys?: boolean;

  item_type?: 'RUN' | 'THREAD';

  /**
   * The reviewers' result for each rubric key.
   */
  key_agreements?: { [key: string]: ItemListResponse.KeyAgreements };

  /**
   * LastReviewedTime is always present on the wire (null until reviewed).
   */
  last_reviewed_time?: string;

  project_id?: string;

  queue_id?: string;

  reserved_by?: Array<string>;

  run_id?: string;

  source_proposed_example_id?: string;

  source_rule_id?: string;

  source_type?: 'RULE' | 'UI' | 'API' | 'BULK_ADD' | 'FLAG_ISSUE' | null;

  start_time?: string;

  thread_id?: string;
}

export namespace ItemListResponse {
  export interface KeyAgreements {
    answer?: ItemsAPI.AnnotationQueueItemAnswer;

    has_final?: boolean;

    state?: ItemsAPI.AnnotationQueueItemAgreementState;
  }
}

export interface ItemCreateStatusResponse {
  is_archived?: boolean;

  override_added_at?: string;

  queue_item_id?: string;

  status?: 'viewed' | 'completed';
}

export type ItemDeleteAllResponse = { [key: string]: string };

export interface ItemRetrieveCountResponse {
  count?: number;
}

export interface ItemRetrievePlacementResponse {
  /**
   * Cursor for the items list with status=archived and, when has_unresolved_keys is
   * true, agreement=disagreed&has_unresolved_keys=true, otherwise
   * has_unresolved_keys=false. Null opens the first page.
   */
  agreement_cursor?: string | null;

  cursor?: string;

  /**
   * Whether an archived item has a disagreed rubric key with no final answer.
   * Omitted unless the item is archived and multi-reviewer queues are on.
   */
  has_unresolved_keys?: boolean;

  item_type?: 'RUN' | 'THREAD';

  position?: number;

  section?: 'needs_my_review' | 'needs_others_review' | 'waiting_on_others' | 'archived';

  /**
   * For an item in needs_others_review, the cursor that opens it in
   * waiting_on_others instead, for clients that show that list in its place. Null
   * opens the first page; null for every other section.
   */
  waiting_on_others_cursor?: string | null;
}

export interface ItemRetrieveReviewsResponse {
  keys?: Array<AnnotationQueueItemKeyReviews>;

  reviewers?: Array<ItemRetrieveReviewsResponse.Reviewer>;
}

export namespace ItemRetrieveReviewsResponse {
  export interface Reviewer {
    completed_at?: string;

    email?: string;

    identity_id?: string;

    ls_user_id?: string;

    name?: string;
  }
}

export interface ItemSetFinalResponse {
  answer?: AnnotationQueueItemAnswer;

  final?: AnnotationQueueItemAnswer;

  final_set_at?: string;

  final_set_by?: string;

  has_final?: boolean;

  key?: string;

  state?: AnnotationQueueItemAgreementState;
}

export interface ItemCreateParams {
  /**
   * Query param: Defaults to false. When true, upgrade the traces of added runs from
   * base to extended retention. Thread items are not upgraded.
   */
  extend_trace_retention?: boolean;

  /**
   * Body param
   */
  items?: Array<ItemCreateParams.Item>;
}

export namespace ItemCreateParams {
  export interface Item {
    item_type?: 'RUN' | 'THREAD';

    project_id?: string;

    /**
     * RUN fields
     */
    run_id?: string;

    /**
     * SessionID is an alias for project_id.
     */
    session_id?: string;

    /**
     * SourceProposedExampleID links the queue item to the suggested example it was
     * created from, when applicable.
     */
    source_proposed_example_id?: string;

    start_time?: string;

    thread_id?: string;
  }
}

export interface ItemUpdateParams {
  /**
   * Path param: Annotation queue ID
   */
  queue_id: string;

  /**
   * Body param
   */
  added_at?: string;

  /**
   * Body param
   */
  last_reviewed_time?: string;
}

export interface ItemListParams extends ItemsBidirectionalCursorGetPaginationParams {
  /**
   * Review section: open, waiting_on_others, needs_my_review, needs_others_review,
   * or archived
   */
  status: 'open' | 'waiting_on_others' | 'needs_my_review' | 'needs_others_review' | 'archived';

  /**
   * Only completed items whose reviewers disagreed on at least one rubric key.
   * Returns 501 unless multi-reviewer queues are on for the workspace. Requires
   * status=archived
   */
  agreement?: 'disagreed';

  /**
   * Pagination direction. backward without a cursor starts from the end of the list
   */
  direction?: 'forward' | 'backward';

  /**
   * true: only completed items with a disagreed rubric key that has no final answer.
   * false: every other completed item. Returns 501 unless multi-reviewer queues are
   * on for the workspace. Requires status=archived
   */
  has_unresolved_keys?: boolean;

  /**
   * Filter to RUN or THREAD
   */
  item_type?: 'RUN' | 'THREAD';

  /**
   * Only items whose trace start time is at or before this timestamp. Omit or send
   * the zero time for no bound
   */
  max_start_time?: string;

  /**
   * Only items whose trace start time is at or after this timestamp. Omit or send
   * the zero time for no bound
   */
  min_start_time?: string;

  /**
   * Only items added by this automation rule
   */
  source_rule_id?: string;
}

export interface ItemClearFinalParams {
  /**
   * Annotation queue ID
   */
  queue_id: string;

  /**
   * Annotation queue item ID
   */
  item_id: string;
}

export interface ItemCreateStatusParams {
  override_added_at?: string;

  status?: 'viewed' | 'completed';
}

export interface ItemDeleteAllParams {
  item_ids?: Array<string>;

  run_ids?: Array<string>;
}

export interface ItemRetrieveCountParams {
  /**
   * Count bucket: open, all (the same open items, kept for existing callers),
   * waiting_on_others, needs_my_review, needs_others_review, or archived.
   */
  status: string;

  /**
   * Count only completed items whose reviewers disagreed on at least one rubric key.
   * Returns 501 unless multi-reviewer queues are on for the workspace. Requires
   * status=archived
   */
  agreement?: 'disagreed';

  /**
   * Archived strictly before this time. Only used when status=archived
   */
  end_time?: string;

  /**
   * true: count only completed items with a disagreed rubric key that has no final
   * answer. false: count every other completed item. Returns 501 unless
   * multi-reviewer queues are on for the workspace. Requires status=archived
   */
  has_unresolved_keys?: boolean;

  /**
   * Trace started at or before this time
   */
  max_start_time?: string;

  /**
   * Trace started at or after this time
   */
  min_start_time?: string;

  /**
   * Only items added by this automation rule
   */
  source_rule_id?: string;

  /**
   * Archived strictly after this time. Only used when status=archived
   */
  start_time?: string;
}

export interface ItemRetrievePlacementParams {
  /**
   * Annotation queue ID
   */
  queue_id: string;
}

export interface ItemRetrieveReviewsParams {
  /**
   * Annotation queue ID
   */
  queue_id: string;
}

export interface ItemSetFinalParams {
  /**
   * Path param: Annotation queue ID
   */
  queue_id: string;

  /**
   * Path param: Annotation queue item ID
   */
  item_id: string;

  /**
   * Body param
   */
  score?: number;

  /**
   * Body param
   */
  value?: string;

  /**
   * Body param
   */
  values?: Array<string>;
}

export interface ItemSetReviewParams {
  /**
   * Path param: Annotation queue ID
   */
  queue_id: string;

  /**
   * Path param: Annotation queue item ID
   */
  item_id: string;

  /**
   * Body param
   */
  score?: number;

  /**
   * Body param
   */
  value?: string;

  /**
   * Body param
   */
  values?: Array<string>;
}

export declare namespace Items {
  export {
    type AnnotationQueueItemAgreementState as AnnotationQueueItemAgreementState,
    type AnnotationQueueItemAnswer as AnnotationQueueItemAnswer,
    type AnnotationQueueItemKeyReviews as AnnotationQueueItemKeyReviews,
    type ItemCreateResponse as ItemCreateResponse,
    type ItemUpdateResponse as ItemUpdateResponse,
    type ItemListResponse as ItemListResponse,
    type ItemCreateStatusResponse as ItemCreateStatusResponse,
    type ItemDeleteAllResponse as ItemDeleteAllResponse,
    type ItemRetrieveCountResponse as ItemRetrieveCountResponse,
    type ItemRetrievePlacementResponse as ItemRetrievePlacementResponse,
    type ItemRetrieveReviewsResponse as ItemRetrieveReviewsResponse,
    type ItemSetFinalResponse as ItemSetFinalResponse,
    type ItemListResponsesItemsBidirectionalCursorGetPagination as ItemListResponsesItemsBidirectionalCursorGetPagination,
    type ItemCreateParams as ItemCreateParams,
    type ItemUpdateParams as ItemUpdateParams,
    type ItemListParams as ItemListParams,
    type ItemClearFinalParams as ItemClearFinalParams,
    type ItemCreateStatusParams as ItemCreateStatusParams,
    type ItemDeleteAllParams as ItemDeleteAllParams,
    type ItemRetrieveCountParams as ItemRetrieveCountParams,
    type ItemRetrievePlacementParams as ItemRetrievePlacementParams,
    type ItemRetrieveReviewsParams as ItemRetrieveReviewsParams,
    type ItemSetFinalParams as ItemSetFinalParams,
    type ItemSetReviewParams as ItemSetReviewParams,
  };
}
