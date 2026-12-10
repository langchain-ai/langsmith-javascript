// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../../core/resource';
import * as AccessPoliciesAPI from './access-policies';
import {
  AccessPolicies,
  AccessPolicyAttachParams,
  AccessPolicyDeleteParams,
  AccessPolicyListParams,
  UserGroupAccessPoliciesItemsCursorGetPagination,
  UserGroupAccessPolicy,
} from './access-policies';
import * as MembersAPI from './members';
import {
  MemberAddParams,
  MemberAddResponse,
  MemberDeleteParams,
  MemberListParams,
  MemberListResponse,
  MemberListResponsesItemsCursorGetPagination,
  MemberListWorkspaceParams,
  MemberListWorkspaceResponse,
  MemberListWorkspaceResponsesItemsCursorGetPagination,
  Members,
} from './members';
import * as WorkspacesAPI from './workspaces';
import {
  UserGroupWorkspaceGrant,
  UserGroupWorkspaceGrantsItemsCursorGetPagination,
  WorkspaceCreateParams,
  WorkspaceDeleteParams,
  WorkspaceListParams,
  WorkspaceRetrieveParams,
  WorkspaceUpdateParams,
  Workspaces,
} from './workspaces';
import { APIPromise } from '../../core/api-promise';
import {
  ItemsCursorGetPagination,
  type ItemsCursorGetPaginationParams,
  PagePromise,
} from '../../core/pagination';
import { buildHeaders } from '../../internal/headers';
import { RequestOptions } from '../../internal/request-options';
import { path } from '../../internal/utils/path';

export class UserGroups extends APIResource {
  members: MembersAPI.Members = new MembersAPI.Members(this._client);
  accessPolicies: AccessPoliciesAPI.AccessPolicies = new AccessPoliciesAPI.AccessPolicies(this._client);
  workspaces: WorkspacesAPI.Workspaces = new WorkspacesAPI.Workspaces(this._client);

  /**
   * Creates an organization-wide user group. Needs organization:user-groups:manage.
   * Workspace scoped user groups are not created here: granting an organization-wide
   * user group access to a workspace creates its workspace scoped user group there,
   * so workspace_id and parent_user_group_id return 400.
   */
  create(body: UserGroupCreateParams, options?: RequestOptions): APIPromise<UserGroup> {
    return this._client.post('/api/v1/platform/orgs/current/user-groups', { body, ...options });
  }

  /**
   * Gets one user group in the organization. An organization scoped user group needs
   * organization:user-groups:read. A workspace scoped user group needs
   * workspaces:user-groups:read in its workspace.
   */
  retrieve(userGroupID: string, options?: RequestOptions): APIPromise<UserGroup> {
    return this._client.get(path`/api/v1/platform/orgs/current/user-groups/${userGroupID}`, options);
  }

  /**
   * Renames an organization-wide user group or changes its description or IdP group
   * mapping. Omitted fields are left unchanged, and a null description or
   * idp_group_name clears it. idp_sync_enabled needs an IdP group. A workspace
   * scoped user group returns 400: its workspace grant creates and deletes it. Needs
   * organization:user-groups:manage.
   */
  update(userGroupID: string, body: UserGroupUpdateParams, options?: RequestOptions): APIPromise<UserGroup> {
    return this._client.patch(path`/api/v1/platform/orgs/current/user-groups/${userGroupID}`, {
      body,
      ...options,
    });
  }

  /**
   * Lists the organization's user groups in name order. A page carries next_cursor,
   * which is the value to send back as cursor for the next page, and null once the
   * last page has been read. A cursor this endpoint did not issue, or one issued for
   * different filters, starts again at the first page. Organization scoped user
   * groups are listed when the caller has organization:user-groups:read. Workspace
   * scoped user groups are listed only in workspaces where the caller has
   * workspaces:user-groups:read. With workspace_id, the list has the workspace's own
   * user groups and the organization scoped user groups granted into it, each with
   * role_id and role_name; granted user groups are also listed when the caller has
   * workspaces:user-groups:read in that workspace.
   */
  list(
    query: UserGroupListParams | null | undefined = {},
    options?: RequestOptions,
  ): PagePromise<UserGroupListResponsesItemsCursorGetPagination, UserGroupListResponse> {
    return this._client.getAPIList(
      '/api/v1/platform/orgs/current/user-groups',
      ItemsCursorGetPagination<UserGroupListResponse>,
      { query, ...options },
    );
  }

  /**
   * Deletes an organization-wide user group with its members, workspace grants and
   * access policies, and the workspace scoped user groups under it. A workspace
   * scoped user group returns 400: removing its parent's grant in the workspace
   * deletes it. Returns 204 also when the user group does not exist. Needs
   * organization:user-groups:manage.
   */
  delete(userGroupID: string, options?: RequestOptions): APIPromise<void> {
    return this._client.delete(path`/api/v1/platform/orgs/current/user-groups/${userGroupID}`, {
      ...options,
      headers: buildHeaders([{ Accept: '*/*' }, options?.headers]),
    });
  }
}

export type UserGroupListResponsesItemsCursorGetPagination = ItemsCursorGetPagination<UserGroupListResponse>;

export interface UserGroup {
  id: string;

  created_at: string;

  description: string;

  idp_sync_enabled: boolean;

  name: string;

  organization_id: string;

  updated_at: string;

  idp_group_name?: string;

  /**
   * ParentUserGroupID is the organization-wide user group a workspace user group
   * belongs to. It is omitted for organization-wide user groups.
   */
  parent_user_group_id?: string;

  /**
   * WorkspaceID is the workspace the user group belongs to. It is omitted for
   * organization-wide user groups.
   */
  workspace_id?: string;
}

export interface UserGroupListResponse {
  id: string;

  created_at: string;

  description: string;

  idp_sync_enabled: boolean;

  name: string;

  organization_id: string;

  updated_at: string;

  idp_group_name?: string;

  /**
   * ParentUserGroupID is the organization-wide user group a workspace user group
   * belongs to. It is omitted for organization-wide user groups.
   */
  parent_user_group_id?: string;

  /**
   * RoleID is the role an organization scoped user group is granted in the workspace
   * given by the workspace_id filter. It is omitted otherwise.
   */
  role_id?: string;

  /**
   * RoleName is the display name of RoleID.
   */
  role_name?: string;

  /**
   * WorkspaceID is the workspace the user group belongs to. It is omitted for
   * organization-wide user groups.
   */
  workspace_id?: string;
}

export interface UserGroupCreateParams {
  /**
   * Name of the user group. It must be unique among the organization's
   * organization-wide user groups.
   */
  name: string;

  /**
   * Description of the user group. Defaults to empty.
   */
  description?: string;

  /**
   * Rejected with 400 for the same reason as workspace_id.
   */
  parent_user_group_id?: string;

  /**
   * Rejected with 400, so a request for a workspace user group does not create an
   * organization-wide user group. Granting a user group a workspace creates its
   * workspace user group.
   */
  workspace_id?: string;
}

export interface UserGroupUpdateParams {
  /**
   * Description is cleared by null.
   */
  description?: string | null;

  /**
   * IdpGroupName is cleared by null. Workspace scoped user groups cannot have one.
   */
  idp_group_name?: string | null;

  /**
   * IdpSyncEnabled can be true only while the user group has an IdpGroupName.
   */
  idp_sync_enabled?: boolean;

  /**
   * Name is the new name. It must be unique among the organization's
   * organization-wide user groups.
   */
  name?: string;
}

export interface UserGroupListParams extends ItemsCursorGetPaginationParams {
  /**
   * Only return user groups this organization identity is a direct member of
   */
  identity_id?: string;

  /**
   * Only return workspace user groups under this organization-wide user group
   */
  parent_user_group_id?: string;

  /**
   * Only return user groups that belong to or are granted into this workspace
   */
  workspace_id?: string;
}

UserGroups.Members = Members;
UserGroups.AccessPolicies = AccessPolicies;
UserGroups.Workspaces = Workspaces;

export declare namespace UserGroups {
  export {
    type UserGroup as UserGroup,
    type UserGroupListResponse as UserGroupListResponse,
    type UserGroupListResponsesItemsCursorGetPagination as UserGroupListResponsesItemsCursorGetPagination,
    type UserGroupCreateParams as UserGroupCreateParams,
    type UserGroupUpdateParams as UserGroupUpdateParams,
    type UserGroupListParams as UserGroupListParams,
  };

  export {
    Members as Members,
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

  export {
    AccessPolicies as AccessPolicies,
    type UserGroupAccessPolicy as UserGroupAccessPolicy,
    type UserGroupAccessPoliciesItemsCursorGetPagination as UserGroupAccessPoliciesItemsCursorGetPagination,
    type AccessPolicyListParams as AccessPolicyListParams,
    type AccessPolicyDeleteParams as AccessPolicyDeleteParams,
    type AccessPolicyAttachParams as AccessPolicyAttachParams,
  };

  export {
    Workspaces as Workspaces,
    type UserGroupWorkspaceGrant as UserGroupWorkspaceGrant,
    type UserGroupWorkspaceGrantsItemsCursorGetPagination as UserGroupWorkspaceGrantsItemsCursorGetPagination,
    type WorkspaceCreateParams as WorkspaceCreateParams,
    type WorkspaceRetrieveParams as WorkspaceRetrieveParams,
    type WorkspaceUpdateParams as WorkspaceUpdateParams,
    type WorkspaceListParams as WorkspaceListParams,
    type WorkspaceDeleteParams as WorkspaceDeleteParams,
  };
}
