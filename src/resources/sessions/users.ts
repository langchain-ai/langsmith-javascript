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

export class Users extends APIResource {
  /**
   * Stores a user of your application and its traits, such as `name` and `email`,
   * for one tracing project. `user_id` is the ID your runs send in
   * `metadata.user_id`: 1 to 512 characters. `traits` is an optional JSON object of
   * at most 50 keys per request and 16384 bytes as stored, with no null values;
   * `name` and `email` must be strings. Creating a user that already exists returns
   * 409 and never changes the stored traits.
   */
  create(sessionID: string, body: UserCreateParams, options?: RequestOptions): APIPromise<EndUser> {
    return this._client.post(path`/api/v1/platform/sessions/${sessionID}/users`, { body, ...options });
  }

  /**
   * Returns one user of your application and its traits in a tracing project.
   * URL-encode `user_id` in the path, but send a `/` in it as is, not as `%2F`. A
   * user ID with a `.` or `..` part, `//`, or a leading `/` cannot be used in the
   * path: proxies rewrite it to a different path.
   */
  retrieve(userID: string, params: UserRetrieveParams, options?: RequestOptions): APIPromise<EndUser> {
    const { session_id } = params;
    return this._client.get(path`/api/v1/platform/sessions/${session_id}/users/${userID}`, options);
  }

  /**
   * Merges `traits` into the stored traits of an existing user of your application
   * in a tracing project: keys you send overwrite stored values, keys you do not
   * send are kept, and a key sent as `null` is removed. `traits` is a JSON object of
   * at most 50 keys per request; `name` and `email` must be strings or null. The
   * merged traits may be at most 16384 bytes as stored. Every successful update sets
   * `updated_at`. Updating a user that does not exist returns 404 and never creates
   * it. Because the response includes the stored traits, the caller needs permission
   * to read runs as well as create them. URL-encode `user_id` in the path, but send
   * a `/` in it as is, not as `%2F`. A user ID with a `.` or `..` part, `//`, or a
   * leading `/` cannot be used in the path: proxies rewrite it to a different path.
   */
  update(userID: string, params: UserUpdateParams, options?: RequestOptions): APIPromise<EndUser> {
    const { session_id, ...body } = params;
    return this._client.patch(path`/api/v1/platform/sessions/${session_id}/users/${userID}`, {
      body,
      ...options,
    });
  }

  /**
   * Returns one page of the users of your application in a tracing project, most
   * recently updated first. `page_size` sets the number of users per page. To get
   * the next page, pass the response's `next_cursor` as `cursor` with the same other
   * parameters; `next_cursor` is null on the last page. `user_id_prefix` returns
   * only users whose `user_id` starts with it, matched literally and
   * case-sensitively.
   */
  list(
    sessionID: string,
    query: UserListParams | null | undefined = {},
    options?: RequestOptions,
  ): PagePromise<EndUsersItemsCursorGetPagination, EndUser> {
    return this._client.getAPIList(
      path`/api/v1/platform/sessions/${sessionID}/users`,
      ItemsCursorGetPagination<EndUser>,
      { query, ...options },
    );
  }
}

export type EndUsersItemsCursorGetPagination = ItemsCursorGetPagination<EndUser>;

export interface EndUser {
  created_at: string;

  traits: unknown;

  updated_at: string;

  user_id: string;
}

export interface UserCreateParams {
  /**
   * The user's ID, as sent in metadata.user_id on runs.
   */
  user_id: string;

  /**
   * Traits to store, such as name and email. Defaults to an empty object.
   */
  traits?: unknown;
}

export interface UserRetrieveParams {
  /**
   * Tracing project ID
   */
  session_id: string;
}

export interface UserUpdateParams {
  /**
   * Path param: Tracing project ID
   */
  session_id: string;

  /**
   * Body param: Traits to merge into the stored traits. A key with a null value is
   * removed.
   */
  traits: unknown;
}

export interface UserListParams extends ItemsCursorGetPaginationParams {
  /**
   * Return only users whose user_id starts with this text
   */
  user_id_prefix?: string;
}

export declare namespace Users {
  export {
    type EndUser as EndUser,
    type EndUsersItemsCursorGetPagination as EndUsersItemsCursorGetPagination,
    type UserCreateParams as UserCreateParams,
    type UserRetrieveParams as UserRetrieveParams,
    type UserUpdateParams as UserUpdateParams,
    type UserListParams as UserListParams,
  };
}
