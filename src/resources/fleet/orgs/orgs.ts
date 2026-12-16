// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../../../core/resource';
import * as TenantsAPI from './tenants';
import {
  TenantListParams,
  TenantListResponse,
  TenantListResponsesItemsCursorGetPagination,
  Tenants,
} from './tenants';
import {
  ItemsCursorGetPagination,
  type ItemsCursorGetPaginationParams,
  PagePromise,
} from '../../../core/pagination';
import { RequestOptions } from '../../../internal/request-options';

export class Orgs extends APIResource {
  tenants: TenantsAPI.Tenants = new TenantsAPI.Tenants(this._client);

  /**
   * Returns the organizations the authenticated caller belongs to. This endpoint
   * does not require X-Tenant-Id and is the entry point for Fleet bootstrap: take an
   * organization's `id` and list its workspaces via GET
   * /v1/fleet/orgs/{org_id}/tenants, then call workspace-scoped endpoints with that
   * tenant's id in X-Tenant-Id.
   *
   * @example
   * ```ts
   * // Automatically fetches more pages as needed.
   * for await (const orgListResponse of client.fleet.orgs.list()) {
   *   // ...
   * }
   * ```
   */
  list(
    query: OrgListParams | null | undefined = {},
    options?: RequestOptions,
  ): PagePromise<OrgListResponsesItemsCursorGetPagination, OrgListResponse> {
    return this._client.getAPIList('/v1/fleet/orgs', ItemsCursorGetPagination<OrgListResponse>, {
      query,
      ...options,
    });
  }
}

export type OrgListResponsesItemsCursorGetPagination = ItemsCursorGetPagination<OrgListResponse>;

export interface OrgListResponse {
  id?: string;

  display_name?: string;

  is_personal?: boolean;
}

export interface OrgListParams extends ItemsCursorGetPaginationParams {}

Orgs.Tenants = Tenants;

export declare namespace Orgs {
  export {
    type OrgListResponse as OrgListResponse,
    type OrgListResponsesItemsCursorGetPagination as OrgListResponsesItemsCursorGetPagination,
    type OrgListParams as OrgListParams,
  };

  export {
    Tenants as Tenants,
    type TenantListResponse as TenantListResponse,
    type TenantListResponsesItemsCursorGetPagination as TenantListResponsesItemsCursorGetPagination,
    type TenantListParams as TenantListParams,
  };
}
