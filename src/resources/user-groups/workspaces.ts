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

export class Workspaces extends APIResource {
  /**
   * Gives an organization-wide user group a role in a workspace. User Group members
   * who are members of the workspace get the role's permissions there, and their
   * workspace identities are recorded as the user group's members in the workspace.
   * The grant also creates the user group's workspace scoped user group in the
   * workspace, named after the user group and the workspace id, with no members or
   * access policies. A user group has at most one grant per workspace. A workspace
   * scoped user group's grant is set when it is created, so it cannot be granted.
   * Needs organization:user-groups:manage-grants.
   */
  create(
    userGroupID: string,
    body: WorkspaceCreateParams,
    options?: RequestOptions,
  ): APIPromise<UserGroupWorkspaceGrant> {
    return this._client.post(path`/api/v1/platform/orgs/current/user-groups/${userGroupID}/workspaces`, {
      body,
      ...options,
    });
  }

  /**
   * Gets an organization-wide user group's grant in one workspace. A workspace
   * scoped user group returns 400, since its access to its own workspace is set when
   * it is created. Needs organization:user-groups:read, or
   * workspaces:user-groups:read in the workspace.
   */
  retrieve(
    workspaceID: string,
    params: WorkspaceRetrieveParams,
    options?: RequestOptions,
  ): APIPromise<UserGroupWorkspaceGrant> {
    const { user_group_id } = params;
    return this._client.get(
      path`/api/v1/platform/orgs/current/user-groups/${user_group_id}/workspaces/${workspaceID}`,
      options,
    );
  }

  /**
   * Changes an organization-wide user group's role in a workspace it has access to.
   * User Group members get the new role's permissions there in place of the old
   * role's. Access policies attached to the user group for the workspace stay
   * attached. Needs organization:user-groups:manage-grants.
   */
  update(
    workspaceID: string,
    params: WorkspaceUpdateParams,
    options?: RequestOptions,
  ): APIPromise<UserGroupWorkspaceGrant> {
    const { user_group_id, ...body } = params;
    return this._client.patch(
      path`/api/v1/platform/orgs/current/user-groups/${user_group_id}/workspaces/${workspaceID}`,
      { body, ...options },
    );
  }

  /**
   * Lists the workspaces an organization-wide user group has access to and its role
   * in each. A workspace scoped user group returns 400, since its access to its own
   * workspace is set when it is created. A page carries next_cursor, which is the
   * value to send back as cursor for the next page, and null once the last page has
   * been read. A cursor this endpoint did not issue for this user group starts again
   * at the first page. Needs organization:user-groups:read.
   */
  list(
    userGroupID: string,
    query: WorkspaceListParams | null | undefined = {},
    options?: RequestOptions,
  ): PagePromise<UserGroupWorkspaceGrantsItemsCursorGetPagination, UserGroupWorkspaceGrant> {
    return this._client.getAPIList(
      path`/api/v1/platform/orgs/current/user-groups/${userGroupID}/workspaces`,
      ItemsCursorGetPagination<UserGroupWorkspaceGrant>,
      { query, ...options },
    );
  }

  /**
   * Removes an organization-wide user group's grant in a workspace. This also
   * detaches the user group's access policies attached for that workspace and
   * deletes the user group's workspace scoped user group there. Policies attached
   * for every workspace stay. Returns 204 also when the user group had no access to
   * the workspace. Needs organization:user-groups:manage-grants.
   */
  delete(workspaceID: string, params: WorkspaceDeleteParams, options?: RequestOptions): APIPromise<void> {
    const { user_group_id } = params;
    return this._client.delete(
      path`/api/v1/platform/orgs/current/user-groups/${user_group_id}/workspaces/${workspaceID}`,
      { ...options, headers: buildHeaders([{ Accept: '*/*' }, options?.headers]) },
    );
  }
}

export type UserGroupWorkspaceGrantsItemsCursorGetPagination =
  ItemsCursorGetPagination<UserGroupWorkspaceGrant>;

export interface UserGroupWorkspaceGrant {
  created_at: string;

  role_id: string;

  role_name: string;

  updated_at: string;

  workspace_id: string;
}

export interface WorkspaceCreateParams {
  /**
   * RoleID is a workspace role: a built-in one, or a custom one in this
   * organization.
   */
  role_id: string;

  /**
   * WorkspaceID is a workspace in this organization that the user group has no
   * access to yet.
   */
  workspace_id: string;
}

export interface WorkspaceRetrieveParams {
  /**
   * User Group ID
   */
  user_group_id: string;
}

export interface WorkspaceUpdateParams {
  /**
   * Path param: User Group ID
   */
  user_group_id: string;

  /**
   * Body param: RoleID is a workspace role: a built-in one, or a custom one in this
   * organization.
   */
  role_id: string;
}

export interface WorkspaceListParams extends ItemsCursorGetPaginationParams {}

export interface WorkspaceDeleteParams {
  /**
   * User Group ID
   */
  user_group_id: string;
}

export declare namespace Workspaces {
  export {
    type UserGroupWorkspaceGrant as UserGroupWorkspaceGrant,
    type UserGroupWorkspaceGrantsItemsCursorGetPagination as UserGroupWorkspaceGrantsItemsCursorGetPagination,
    type WorkspaceCreateParams as WorkspaceCreateParams,
    type WorkspaceRetrieveParams as WorkspaceRetrieveParams,
    type WorkspaceUpdateParams as WorkspaceUpdateParams,
    type WorkspaceListParams as WorkspaceListParams,
    type WorkspaceDeleteParams as WorkspaceDeleteParams,
  };
}
