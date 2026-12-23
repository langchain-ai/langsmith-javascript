// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../../core/resource';
import * as RunsAPI from '../runs/runs';
import {
  ItemsCursorPostPagination,
  type ItemsCursorPostPaginationParams,
  PagePromise,
} from '../../core/pagination';
import { RequestOptions } from '../../internal/request-options';
import { path } from '../../internal/utils/path';

export class ExperimentRuns extends APIResource {
  /**
   * Returns a paginated page of dataset examples with runs from the requested
   * experiments. Response uses the canonical `{items, next_cursor}` envelope.
   *
   * `example_filter` restricts the page to examples whose reference outputs match
   * all of its conditions, matched like a run's output key filter, for example
   * `{"outputs": [{"key": {"operator": "eq", "value": "shouldDelegate"}, "value": {"operator": "contains", "value": "true"}}]}`.
   * It uses only the first 1000 matching examples, by example ID. It returns 400
   * when the dataset is too large to filter, and 503 when the filter takes too long
   * to evaluate.
   *
   * Self-hosted deployments require LangSmith `v0.16` or later.
   */
  query(
    datasetID: string,
    body: ExperimentRunQueryParams,
    options?: RequestOptions,
  ): PagePromise<ExperimentRunQueryResponsesItemsCursorPostPagination, ExperimentRunQueryResponse> {
    return this._client.getAPIList(
      path`/api/v2/datasets/${datasetID}/experiment-runs`,
      ItemsCursorPostPagination<ExperimentRunQueryResponse>,
      { body, method: 'post', ...options },
    );
  }
}

export type ExperimentRunQueryResponsesItemsCursorPostPagination =
  ItemsCursorPostPagination<ExperimentRunQueryResponse>;

export interface ExperimentRunQueryResponse {
  /**
   * `id` is the dataset example UUID.
   */
  id?: string;

  /**
   * `attachment_urls` maps each attachment name to a pre-signed download URL.
   */
  attachment_urls?: unknown;

  /**
   * `created_at` is when the example was created (RFC3339 date-time).
   */
  created_at?: string;

  /**
   * `dataset_id` is the parent dataset UUID.
   */
  dataset_id?: string;

  /**
   * `inputs` is the example input payload (arbitrary JSON object).
   */
  inputs?: unknown;

  /**
   * `metadata` is arbitrary user-defined JSON metadata on the example.
   */
  metadata?: unknown;

  /**
   * `modified_at` is when the example was last modified (RFC3339 date-time).
   */
  modified_at?: string;

  /**
   * `name` is the example's optional name.
   */
  name?: string;

  /**
   * `outputs` is the example reference-output payload (arbitrary JSON object).
   */
  outputs?: unknown;

  /**
   * `runs` is the list of experiment runs produced for this example.
   */
  runs?: Array<RunsAPI.Run>;

  /**
   * `source_run_id` is the run UUID the example was created from, if any.
   */
  source_run_id?: string;
}

export interface ExperimentRunQueryParams extends ItemsCursorPostPaginationParams {
  /**
   * `comparative_experiment_id` scopes pairwise-annotation feedback (optional).
   */
  comparative_experiment_id?: string;

  /**
   * `example_filter` restricts the page to dataset examples whose reference outputs
   * match all of its conditions, evaluated at the experiments' dataset version
   * (optional). Examples without runs in the requested experiments are left out.
   * Combined with `example_ids`, only examples in both are returned. Only the first
   * 1000 matching examples, by example ID, are used.
   */
  example_filter?: ExperimentRunQueryParams.ExampleFilter;

  /**
   * `example_ids` optionally restricts the page to these dataset example UUIDs (max
   * 1000).
   */
  example_ids?: Array<string>;

  /**
   * `experiment_ids` lists the experiment (tracing session) UUIDs to query.
   * Required, non-empty.
   */
  experiment_ids?: Array<string>;

  /**
   * `filters` maps a project (session) UUID string to a list of filter expressions
   * (optional).
   */
  filters?: { [key: string]: Array<string> };

  /**
   * `selects` lists which run properties to include. Omitted => only `id`. Tokens
   * mirror /v2/runs/query.
   */
  selects?: Array<RunsAPI.RunSelectField>;

  /**
   * `sort` controls feedback-score sorting (single project only).
   */
  sort?: ExperimentRunQueryParams.Sort;
}

export namespace ExperimentRunQueryParams {
  /**
   * `example_filter` restricts the page to dataset examples whose reference outputs
   * match all of its conditions, evaluated at the experiments' dataset version
   * (optional). Examples without runs in the requested experiments are left out.
   * Combined with `example_ids`, only examples in both are returned. Only the first
   * 1000 matching examples, by example ID, are used.
   */
  export interface ExampleFilter {
    /**
     * `outputs` lists 1 to 20 conditions on the example's reference outputs. An
     * example is kept only when it matches all of them.
     */
    outputs: Array<ExampleFilter.Output>;
  }

  export namespace ExampleFilter {
    export interface Output {
      /**
       * `key` matches the key path. A condition with only `key` keeps examples that have
       * a matching key.
       */
      key?: Output.Key;

      /**
       * `value` matches the value text. `contains` keeps examples with a value that
       * contains the text, under a matching key when `key` is given. `not_contains`
       * keeps examples where no value contains the text; with `key`, the example must
       * have a matching key and no value under it may contain the text, so
       * `{"labels": ["sales", "support"]}` fails "labels does not contain support".
       */
      value?: Output.Value;
    }

    export namespace Output {
      /**
       * `key` matches the key path. A condition with only `key` keeps examples that have
       * a matching key.
       */
      export interface Key {
        /**
         * `operator` is how the key path is compared with `value`: `eq` is the same path,
         * `neq` a different path, `contains` and `not_contains` test whether the path
         * contains `value`, and `in` is any of the paths in `value`.
         */
        operator: 'eq' | 'neq' | 'contains' | 'not_contains' | 'in';

        /**
         * `value` is a key path of 1 to 256 characters, such as `shouldDelegate` or
         * `answer.text`. For `in`, it is an array of 1 to 100 key paths.
         */
        value: unknown;
      }

      /**
       * `value` matches the value text. `contains` keeps examples with a value that
       * contains the text, under a matching key when `key` is given. `not_contains`
       * keeps examples where no value contains the text; with `key`, the example must
       * have a matching key and no value under it may contain the text, so
       * `{"labels": ["sales", "support"]}` fails "labels does not contain support".
       */
      export interface Value {
        /**
         * `operator` is `contains` or `not_contains`.
         */
        operator: 'contains' | 'not_contains';

        /**
         * `value` is the text to look for, 1 to 512 characters. A string value is searched
         * without its quotes; other values are searched as JSON, such as `true` or `42`.
         */
        value: string;
      }
    }
  }

  /**
   * `sort` controls feedback-score sorting (single project only).
   */
  export interface Sort {
    /**
     * `by` is the feedback selector, e.g. `feedback.correctness` (the `feedback.`
     * prefix is optional).
     */
    by?: string;

    /**
     * `order` is `ASC` or `DESC` (defaults to `DESC`).
     */
    order?: string;
  }
}

export declare namespace ExperimentRuns {
  export {
    type ExperimentRunQueryResponse as ExperimentRunQueryResponse,
    type ExperimentRunQueryResponsesItemsCursorPostPagination as ExperimentRunQueryResponsesItemsCursorPostPagination,
    type ExperimentRunQueryParams as ExperimentRunQueryParams,
  };
}
