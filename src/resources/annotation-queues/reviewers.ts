// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../../core/resource';
import { APIPromise } from '../../core/api-promise';
import {
  ItemsCursorGetPagination,
  type ItemsCursorGetPaginationParams,
  PagePromise,
} from '../../core/pagination';
import { buildHeaders } from '../../internal/headers';
import { RequestOptions } from '../../internal/request-options';
import { path } from '../../internal/utils/path';

export class Reviewers extends APIResource {
  /**
   * Adds a workspace member, by identity ID, to the queue's assigned reviewers.
   * Adding someone who is already a reviewer changes nothing and still returns 201.
   * Requires permission to update the queue. When multi-reviewer queues are on for
   * the workspace and the queue is a single queue, the person must be an active
   * workspace member who can update the queue and create feedback, or the request
   * fails with 400; if the queue's reviews per item is set, the new reviewer can be
   * given pending reviews nobody has opened (see should_redistribute).
   */
  create(
    queueID: string,
    body: ReviewerCreateParams,
    options?: RequestOptions,
  ): APIPromise<ReviewerCreateResponse> {
    return this._client.post(path`/api/v1/platform/annotation-queues/${queueID}/reviewers`, {
      body,
      ...options,
    });
  }

  /**
   * List a queue's reviewers with how many reviews each has waiting, how many they
   * have completed, and when they last completed one. Includes everyone on the
   * queue's roster and anyone else who has reviewed on the queue, such as people
   * removed from the roster; is_on_roster tells them apart. name and email are left
   * out when a reviewer cannot be looked up. Only single queues are supported, and
   * the endpoint returns 501 unless multi-reviewer is on for the workspace.
   */
  list(
    queueID: string,
    query: ReviewerListParams | null | undefined = {},
    options?: RequestOptions,
  ): PagePromise<ReviewerListResponsesItemsCursorGetPagination, ReviewerListResponse> {
    return this._client.getAPIList(
      path`/api/v1/platform/annotation-queues/${queueID}/reviewers`,
      ItemsCursorGetPagination<ReviewerListResponse>,
      { query, ...options },
    );
  }

  /**
   * Removes a person, by identity ID, from the queue's assigned reviewers. Removing
   * someone who is not a reviewer changes nothing and still returns 204. Requires
   * permission to update the queue. When multi-reviewer queues are on for the
   * workspace and the queue is a single queue, their unfinished reviews go to the
   * remaining reviewers, and the request fails with 400 if it would leave fewer
   * reviewers than the queue's reviews per item.
   */
  delete(identityID: string, params: ReviewerDeleteParams, options?: RequestOptions): APIPromise<void> {
    const { queue_id } = params;
    return this._client.delete(path`/api/v1/platform/annotation-queues/${queue_id}/reviewers/${identityID}`, {
      ...options,
      headers: buildHeaders([{ Accept: '*/*' }, options?.headers]),
    });
  }
}

export type ReviewerListResponsesItemsCursorGetPagination = ItemsCursorGetPagination<ReviewerListResponse>;

export interface ReviewerCreateResponse {
  /**
   * Identity ID of the reviewer that was added.
   */
  identity_id?: string;
}

export interface ReviewerListResponse {
  completed_count?: number;

  email?: string;

  identity_id?: string;

  is_on_roster?: boolean;

  last_active_at?: string;

  name?: string;

  pending_count?: number;
}

export interface ReviewerCreateParams {
  /**
   * Identity ID of the workspace member to add: the id in a queue's
   * assigned_reviewers, not a user ID.
   */
  identity_id: string;

  /**
   * Give the new reviewer pending reviews nobody has opened. Defaults to true. Only
   * applies when the queue's reviews per item is a number.
   */
  should_redistribute?: boolean;
}

export interface ReviewerListParams extends ItemsCursorGetPaginationParams {}

export interface ReviewerDeleteParams {
  /**
   * Queue ID
   */
  queue_id: string;
}

export declare namespace Reviewers {
  export {
    type ReviewerCreateResponse as ReviewerCreateResponse,
    type ReviewerListResponse as ReviewerListResponse,
    type ReviewerListResponsesItemsCursorGetPagination as ReviewerListResponsesItemsCursorGetPagination,
    type ReviewerCreateParams as ReviewerCreateParams,
    type ReviewerListParams as ReviewerListParams,
    type ReviewerDeleteParams as ReviewerDeleteParams,
  };
}
