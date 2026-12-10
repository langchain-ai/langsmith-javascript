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

export class Members extends APIResource {
  /**
   * Lists the members of a user group. A page carries next_cursor, which is the
   * value to send back as cursor for the next page, and null once the last page has
   * been read. A cursor this endpoint did not issue for this user group starts again
   * at the first page. An organization scoped user group needs
   * organization:user-groups:read. A workspace scoped user group needs
   * workspaces:user-groups:read in its workspace.
   */
  list(
    userGroupID: string,
    query: MemberListParams | null | undefined = {},
    options?: RequestOptions,
  ): PagePromise<MemberListResponsesItemsCursorGetPagination, MemberListResponse> {
    return this._client.getAPIList(
      path`/api/v1/platform/orgs/current/user-groups/${userGroupID}/members`,
      ItemsCursorGetPagination<MemberListResponse>,
      { query, ...options },
    );
  }

  /**
   * Removes an organization member from a user group, along with the workspace
   * identities the user group recorded for them. Returns 204 also when the identity
   * was not a member. Needs the same permissions as adding members.
   */
  delete(identityID: string, params: MemberDeleteParams, options?: RequestOptions): APIPromise<void> {
    const { user_group_id } = params;
    return this._client.delete(
      path`/api/v1/platform/orgs/current/user-groups/${user_group_id}/members/${identityID}`,
      { ...options, headers: buildHeaders([{ Accept: '*/*' }, options?.headers]) },
    );
  }

  /**
   * Adds organization members to a user group and returns a status for each
   * identity: CREATED when it was added, UNCHANGED when it was already a member, and
   * FAILED when it is not an organization identity in this organization. A workspace
   * scoped user group only takes people who are members of its workspace, and also
   * records their workspace identity. An organization scoped user group records each
   * person's workspace identity in every workspace it is granted into. The other
   * identities are still added. A workspace scoped user group needs
   * workspaces:user-groups:manage-members in its workspace, and an organization
   * scoped user group needs organization:user-groups:manage-members.
   */
  add(userGroupID: string, body: MemberAddParams, options?: RequestOptions): APIPromise<MemberAddResponse> {
    return this._client.post(path`/api/v1/platform/orgs/current/user-groups/${userGroupID}/members`, {
      body,
      ...options,
    });
  }

  /**
   * Lists the workspace identities of a workspace scoped user group's members. A
   * page carries next_cursor, which is the value to send back as cursor for the next
   * page, and null once the last page has been read. A cursor this endpoint did not
   * issue for this user group starts again at the first page. Needs
   * workspaces:user-groups:read in the user group's workspace.
   */
  listWorkspace(
    userGroupID: string,
    query: MemberListWorkspaceParams | null | undefined = {},
    options?: RequestOptions,
  ): PagePromise<MemberListWorkspaceResponsesItemsCursorGetPagination, MemberListWorkspaceResponse> {
    return this._client.getAPIList(
      path`/api/v1/platform/orgs/current/user-groups/${userGroupID}/workspace-members`,
      ItemsCursorGetPagination<MemberListWorkspaceResponse>,
      { query, ...options },
    );
  }
}

export type MemberListResponsesItemsCursorGetPagination = ItemsCursorGetPagination<MemberListResponse>;

export type MemberListWorkspaceResponsesItemsCursorGetPagination =
  ItemsCursorGetPagination<MemberListWorkspaceResponse>;

export interface MemberListResponse {
  created_at: string;

  identity_id: string;
}

export interface MemberAddResponse {
  statuses: Array<MemberAddResponse.Status>;
}

export namespace MemberAddResponse {
  export interface Status {
    id: string;

    status: 'CREATED' | 'UNCHANGED' | 'FAILED';

    description?: string;
  }
}

export interface MemberListWorkspaceResponse {
  created_at: string;

  identity_id: string;

  workspace_id: string;
}

export interface MemberListParams extends ItemsCursorGetPaginationParams {}

export interface MemberDeleteParams {
  /**
   * User Group ID
   */
  user_group_id: string;
}

export interface MemberAddParams {
  /**
   * IdentityIDs are the organization identities of the users to add.
   */
  identity_ids: Array<string>;
}

export interface MemberListWorkspaceParams extends ItemsCursorGetPaginationParams {}

export declare namespace Members {
  export {
    type MemberListResponse as MemberListResponse,
    type MemberAddResponse as MemberAddResponse,
    type MemberListWorkspaceResponse as MemberListWorkspaceResponse,
    type MemberListResponsesItemsCursorGetPagination as MemberListResponsesItemsCursorGetPagination,
    type MemberListWorkspaceResponsesItemsCursorGetPagination as MemberListWorkspaceResponsesItemsCursorGetPagination,
    type MemberListParams as MemberListParams,
    type MemberDeleteParams as MemberDeleteParams,
    type MemberAddParams as MemberAddParams,
    type MemberListWorkspaceParams as MemberListWorkspaceParams,
  };
}
