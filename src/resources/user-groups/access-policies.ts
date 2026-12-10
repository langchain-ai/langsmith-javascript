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

export class AccessPolicies extends APIResource {
  /**
   * Lists the access policies attached to a user group. A page carries next_cursor,
   * which is the value to send back as cursor for the next page, and null once the
   * last page has been read. A cursor this endpoint did not issue for this user
   * group starts again at the first page. An organization scoped user group needs
   * organization:user-groups:read. A workspace scoped user group needs
   * workspaces:user-groups:read in its workspace.
   */
  list(
    userGroupID: string,
    query: AccessPolicyListParams | null | undefined = {},
    options?: RequestOptions,
  ): PagePromise<UserGroupAccessPoliciesItemsCursorGetPagination, UserGroupAccessPolicy> {
    return this._client.getAPIList(
      path`/api/v1/platform/orgs/current/user-groups/${userGroupID}/access-policies`,
      ItemsCursorGetPagination<UserGroupAccessPolicy>,
      { query, ...options },
    );
  }

  /**
   * Detaches an access policy from a user group. A workspace scoped user group's
   * policy is detached from its workspace. An organization-wide user group's policy
   * is detached from the workspace_id given, or from every workspace the user group
   * has access to when it is omitted. Returns 204 also when the policy was not
   * attached. Needs the same permissions as attaching the policy.
   */
  delete(
    accessPolicyID: string,
    params: AccessPolicyDeleteParams,
    options?: RequestOptions,
  ): APIPromise<void> {
    const { user_group_id, workspace_id } = params;
    return this._client.delete(
      path`/api/v1/platform/orgs/current/user-groups/${user_group_id}/access-policies/${accessPolicyID}`,
      { query: { workspace_id }, ...options, headers: buildHeaders([{ Accept: '*/*' }, options?.headers]) },
    );
  }

  /**
   * Attaches an existing access policy in the organization to a user group. A
   * workspace scoped user group's policy applies in its workspace. An
   * organization-wide user group's policy applies in the workspace_id given, or in
   * every workspace the user group has access to when it is omitted. Returns 201
   * when the policy is attached, or 200 when it was already attached. A workspace
   * scoped user group needs workspaces:user-groups:manage-policies in its workspace.
   * An organization scoped user group needs
   * organization:user-groups:manage-policies, and for a policy in one workspace the
   * caller must also be a member of that workspace.
   */
  attach(
    userGroupID: string,
    body: AccessPolicyAttachParams,
    options?: RequestOptions,
  ): APIPromise<UserGroupAccessPolicy> {
    return this._client.post(path`/api/v1/platform/orgs/current/user-groups/${userGroupID}/access-policies`, {
      body,
      ...options,
    });
  }
}

export type UserGroupAccessPoliciesItemsCursorGetPagination = ItemsCursorGetPagination<UserGroupAccessPolicy>;

export interface UserGroupAccessPolicy {
  id: string;

  attached_at: string;

  description: string;

  effect: 'allow' | 'deny';

  name: string;

  /**
   * When the policy stops applying. Null means the policy never expires. A policy
   * past its end time stays attached and listed, but no longer grants or denies
   * access.
   */
  expires_at?: string | null;

  /**
   * WorkspaceID is the workspace the policy applies in. It is omitted when the
   * policy applies in every workspace an organization-wide user group has access to.
   */
  workspace_id?: string;
}

export interface AccessPolicyListParams extends ItemsCursorGetPaginationParams {}

export interface AccessPolicyDeleteParams {
  /**
   * Path param: User Group ID
   */
  user_group_id: string;

  /**
   * Query param: Workspace the policy was attached in
   */
  workspace_id?: string;
}

export interface AccessPolicyAttachParams {
  /**
   * AccessPolicyID is an existing access policy in this organization. Attaching one
   * that is already attached returns it with 200.
   */
  access_policy_id: string;

  /**
   * WorkspaceID limits an organization-wide user group's policy to one workspace.
   * Omit it to apply the policy in every workspace the user group has access to. A
   * workspace user group's policy always applies in the user group's workspace, so
   * this must be omitted or match it.
   */
  workspace_id?: string;
}

export declare namespace AccessPolicies {
  export {
    type UserGroupAccessPolicy as UserGroupAccessPolicy,
    type UserGroupAccessPoliciesItemsCursorGetPagination as UserGroupAccessPoliciesItemsCursorGetPagination,
    type AccessPolicyListParams as AccessPolicyListParams,
    type AccessPolicyDeleteParams as AccessPolicyDeleteParams,
    type AccessPolicyAttachParams as AccessPolicyAttachParams,
  };
}
