// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../../../core/resource';
import {
  ItemsCursorGetPagination,
  type ItemsCursorGetPaginationParams,
  PagePromise,
} from '../../../core/pagination';
import { RequestOptions } from '../../../internal/request-options';
import { path } from '../../../internal/utils/path';

export class Tenants extends APIResource {
  /**
   * Returns the LangSmith tenants/workspaces visible to the authenticated caller in
   * the requested organization. This endpoint does not require X-Tenant-Id and is
   * intended for Fleet bootstrap.
   *
   * @example
   * ```ts
   * // Automatically fetches more pages as needed.
   * for await (const tenantListResponse of client.fleet.orgs.tenants.list(
   *   'org_id',
   * )) {
   *   // ...
   * }
   * ```
   */
  list(
    orgID: string,
    query: TenantListParams | null | undefined = {},
    options?: RequestOptions,
  ): PagePromise<TenantListResponsesItemsCursorGetPagination, TenantListResponse> {
    return this._client.getAPIList(
      path`/v1/fleet/orgs/${orgID}/tenants`,
      ItemsCursorGetPagination<TenantListResponse>,
      { query, ...options },
    );
  }
}

export type TenantListResponsesItemsCursorGetPagination = ItemsCursorGetPagination<TenantListResponse>;

export interface TenantListResponse {
  id?: string;

  created_at?: string;

  data_plane_name?: string | null;

  data_plane_region?: string | null;

  data_plane_url?: string;

  is_personal?: boolean;

  name?: string;

  organization_id?: string;

  permissions?: Array<string>;

  tenant_handle?: string;
}

export interface TenantListParams extends ItemsCursorGetPaginationParams {}

export declare namespace Tenants {
  export {
    type TenantListResponse as TenantListResponse,
    type TenantListResponsesItemsCursorGetPagination as TenantListResponsesItemsCursorGetPagination,
    type TenantListParams as TenantListParams,
  };
}
