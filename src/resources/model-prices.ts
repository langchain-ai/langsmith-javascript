// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../core/resource';
import { APIPromise } from '../core/api-promise';
import {
  ItemsCursorGetPagination,
  type ItemsCursorGetPaginationParams,
  PagePromise,
} from '../core/pagination';
import { buildHeaders } from '../internal/headers';
import { RequestOptions } from '../internal/request-options';
import { path } from '../internal/utils/path';

export class ModelPrices extends APIResource {
  /**
   * Price a model for every workspace in the organization.
   *
   * To price one of the organization's saved model configurations instead, set
   * `model_config_id` and leave out `match_pattern`. The caller also needs
   * `organization:manage-model-configs`.
   *
   * @example
   * ```ts
   * const modelPrice = await client.modelPrices.create({
   *   completion_cost: '0.000008',
   *   name: 'gpt-4o (negotiated rate)',
   *   prompt_cost: '0.000002',
   * });
   * ```
   */
  create(body: ModelPriceCreateParams, options?: RequestOptions): APIPromise<ModelPrice> {
    return this._client.post('/api/v1/orgs/current/model-price-map', { body, ...options });
  }

  /**
   * Get one model price this organization has set.
   *
   * @example
   * ```ts
   * const modelPrice = await client.modelPrices.retrieve(
   *   '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
   * );
   * ```
   */
  retrieve(id: string, options?: RequestOptions): APIPromise<ModelPrice> {
    return this._client.get(path`/api/v1/orgs/current/model-price-map/${id}`, options);
  }

  /**
   * Replace every field of a model price this organization has set.
   *
   * The request body is the full entry, not a partial update: omitted optional
   * fields are reset to their defaults. Costs already recorded on existing runs are
   * not recomputed. A model config's price keeps its `model_config_id`, and updating
   * it also needs `organization:manage-model-configs`.
   *
   * @example
   * ```ts
   * const modelPrice = await client.modelPrices.update(
   *   '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
   *   {
   *     completion_cost: '0.000008',
   *     name: 'gpt-4o (negotiated rate)',
   *     prompt_cost: '0.000002',
   *   },
   * );
   * ```
   */
  update(id: string, body: ModelPriceUpdateParams, options?: RequestOptions): APIPromise<ModelPrice> {
    return this._client.put(path`/api/v1/orgs/current/model-price-map/${id}`, { body, ...options });
  }

  /**
   * List the model prices set for this organization.
   *
   * Returns only the organization's own entries, not the workspace or LangSmith
   * default entries a workspace also prices against; list those from a workspace
   * with `GET /model-price-map`.
   *
   * @example
   * ```ts
   * // Automatically fetches more pages as needed.
   * for await (const modelPrice of client.modelPrices.list()) {
   *   // ...
   * }
   * ```
   */
  list(
    query: ModelPriceListParams | null | undefined = {},
    options?: RequestOptions,
  ): PagePromise<ModelPricesItemsCursorGetPagination, ModelPrice> {
    return this._client.getAPIList(
      '/api/v1/orgs/current/model-price-map',
      ItemsCursorGetPagination<ModelPrice>,
      { query, ...options },
    );
  }

  /**
   * Delete an organization model price, whether or not it exists.
   *
   * Deleting a model config's price also needs `organization:manage-model-configs`.
   *
   * @example
   * ```ts
   * await client.modelPrices.delete(
   *   '182bd5e5-6e1a-4fe4-a799-aa6d9a6ab26e',
   * );
   * ```
   */
  delete(id: string, options?: RequestOptions): APIPromise<void> {
    return this._client.delete(path`/api/v1/orgs/current/model-price-map/${id}`, {
      ...options,
      headers: buildHeaders([{ Accept: '*/*' }, options?.headers]),
    });
  }
}

export type ModelPricesItemsCursorGetPagination = ItemsCursorGetPagination<ModelPrice>;

/**
 * A model price entry used to compute the cost of LLM runs.
 */
export interface ModelPrice {
  /**
   * Cost in US dollars per output (completion) token.
   */
  completion_cost: string;

  /**
   * Regular expression matched against the run's model name, for example
   * `^gpt-4o-mini$`.
   */
  match_pattern: string;

  /**
   * Display name for the entry, usually the model name.
   */
  name: string;

  /**
   * Cost in US dollars per input (prompt) token.
   */
  prompt_cost: string;

  /**
   * ID of the entry.
   */
  id?: string;

  /**
   * Cost in US dollars per output token for specific token types, keyed by the token
   * detail name the run reports, for example `audio`. Output tokens not covered here
   * are priced at `completion_cost`.
   */
  completion_cost_details?: { [key: string]: string } | null;

  /**
   * Invocation parameter keys checked, in order, for the model name when the run
   * does not report `ls_model_name` metadata.
   */
  match_path?: Array<string>;

  /**
   * Saved model configuration this price belongs to. It prices only runs made
   * through that configuration, such as LLM gateway requests, and takes precedence
   * over prices matched by model name. Set exactly one of this and `match_pattern`;
   * a request with both or neither is rejected with 422.
   */
  model_config_id?: string | null;

  /**
   * Organization that owns the entry, which every workspace in it prices against
   * unless the workspace overrides it. Null otherwise.
   */
  organization_id?: string | null;

  /**
   * Cost in US dollars per input token for specific token types, keyed by the token
   * detail name the run reports, for example `cache_read`. Input tokens not covered
   * here are priced at `prompt_cost`.
   */
  prompt_cost_details?: { [key: string]: string } | null;

  /**
   * Only price requests with more input tokens than this, for long-context pricing
   * tiers. Null applies to every request.
   */
  prompt_tokens_above?: number | null;

  /**
   * Only price runs from this provider (the `ls_provider` metadata,
   * case-insensitive), for example `openai` or `anthropic`. Null matches any
   * provider.
   */
  provider?: string | null;

  /**
   * Which scope owns the entry. Server-assigned from the route that created it.
   */
  scope?: 'BUILTIN' | 'ORGANIZATION' | 'WORKSPACE';

  /**
   * Only price runs that started at or after this time. Null applies to runs from
   * any time.
   */
  start_time?: string | null;

  /**
   * Workspace that owns the entry. Null for organization entries and for LangSmith
   * default entries.
   */
  tenant_id?: string | null;
}

export interface ModelPriceCreateParams {
  /**
   * Cost in US dollars per output (completion) token.
   */
  completion_cost: number | string;

  /**
   * Display name for the entry, usually the model name.
   */
  name: string;

  /**
   * Cost in US dollars per input (prompt) token.
   */
  prompt_cost: number | string;

  /**
   * Cost in US dollars per output token for specific token types, keyed by the token
   * detail name the run reports, for example `audio`. Output tokens not covered here
   * are priced at `completion_cost`.
   */
  completion_cost_details?: { [key: string]: number | string } | null;

  /**
   * Invocation parameter keys checked, in order, for the model name when the run
   * does not report `ls_model_name` metadata.
   */
  match_path?: Array<string>;

  /**
   * Regular expression matched against the run's model name, for example
   * `^gpt-4o-mini$`.
   */
  match_pattern?: string;

  /**
   * Saved model configuration this price belongs to. It prices only runs made
   * through that configuration, such as LLM gateway requests, and takes precedence
   * over prices matched by model name. Set exactly one of this and `match_pattern`;
   * a request with both or neither is rejected with 422.
   */
  model_config_id?: string | null;

  /**
   * Cost in US dollars per input token for specific token types, keyed by the token
   * detail name the run reports, for example `cache_read`. Input tokens not covered
   * here are priced at `prompt_cost`.
   */
  prompt_cost_details?: { [key: string]: number | string } | null;

  /**
   * Only price requests with more input tokens than this, for long-context pricing
   * tiers. Null applies to every request.
   */
  prompt_tokens_above?: number | null;

  /**
   * Only price runs from this provider (the `ls_provider` metadata,
   * case-insensitive), for example `openai` or `anthropic`. Null matches any
   * provider.
   */
  provider?: string | null;

  /**
   * Only price runs that started at or after this time. Null applies to runs from
   * any time.
   */
  start_time?: string | null;
}

export interface ModelPriceUpdateParams {
  /**
   * Cost in US dollars per output (completion) token.
   */
  completion_cost: number | string;

  /**
   * Display name for the entry, usually the model name.
   */
  name: string;

  /**
   * Cost in US dollars per input (prompt) token.
   */
  prompt_cost: number | string;

  /**
   * Cost in US dollars per output token for specific token types, keyed by the token
   * detail name the run reports, for example `audio`. Output tokens not covered here
   * are priced at `completion_cost`.
   */
  completion_cost_details?: { [key: string]: number | string } | null;

  /**
   * Invocation parameter keys checked, in order, for the model name when the run
   * does not report `ls_model_name` metadata.
   */
  match_path?: Array<string>;

  /**
   * Regular expression matched against the run's model name, for example
   * `^gpt-4o-mini$`.
   */
  match_pattern?: string;

  /**
   * Saved model configuration this price belongs to. It prices only runs made
   * through that configuration, such as LLM gateway requests, and takes precedence
   * over prices matched by model name. Set exactly one of this and `match_pattern`;
   * a request with both or neither is rejected with 422.
   */
  model_config_id?: string | null;

  /**
   * Cost in US dollars per input token for specific token types, keyed by the token
   * detail name the run reports, for example `cache_read`. Input tokens not covered
   * here are priced at `prompt_cost`.
   */
  prompt_cost_details?: { [key: string]: number | string } | null;

  /**
   * Only price requests with more input tokens than this, for long-context pricing
   * tiers. Null applies to every request.
   */
  prompt_tokens_above?: number | null;

  /**
   * Only price runs from this provider (the `ls_provider` metadata,
   * case-insensitive), for example `openai` or `anthropic`. Null matches any
   * provider.
   */
  provider?: string | null;

  /**
   * Only price runs that started at or after this time. Null applies to runs from
   * any time.
   */
  start_time?: string | null;
}

export interface ModelPriceListParams extends ItemsCursorGetPaginationParams {
  /**
   * Only return the prices of these saved model configurations. Without it, prices
   * that belong to a model configuration are left out.
   */
  model_config_id?: Array<string> | null;
}

export declare namespace ModelPrices {
  export {
    type ModelPrice as ModelPrice,
    type ModelPricesItemsCursorGetPagination as ModelPricesItemsCursorGetPagination,
    type ModelPriceCreateParams as ModelPriceCreateParams,
    type ModelPriceUpdateParams as ModelPriceUpdateParams,
    type ModelPriceListParams as ModelPriceListParams,
  };
}
