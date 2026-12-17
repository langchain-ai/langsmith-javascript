// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../core/resource';
import { APIPromise } from '../core/api-promise';
import {
  ItemsCursorGetPagination,
  type ItemsCursorGetPaginationParams,
  PagePromise,
} from '../core/pagination';
import { RequestOptions } from '../internal/request-options';

export class Evaluators extends APIResource {
  /**
   * List run rules. Supplied filters are combined; a rule must match all of them.
   *
   * Deprecated: use GET /api/v2/runs/rules, which returns cursor-paginated results.
   *
   * @deprecated Use listV2 instead, which calls GET /api/v2/runs/rules and returns cursor-paginated results. Will be removed on Apr 1, 2027.
   */
  list(
    query: EvaluatorListParams | null | undefined = {},
    options?: RequestOptions,
  ): APIPromise<EvaluatorListResponse> {
    return this._client.get('/api/v1/runs/rules', { query, ...options });
  }

  /**
   * Create a decision-model evaluator (Jev, SemIf or OpenAI Decisions) from its
   * prompt and questions, and attach it to a project or dataset. Each question's key
   * becomes a feedback key.
   */
  createDecisionModel(
    body: EvaluatorCreateDecisionModelParams,
    options?: RequestOptions,
  ): APIPromise<Evaluator> {
    return this._client.post('/api/v1/runs/rules/decision-models', { body, ...options });
  }

  /**
   * Create a run rule (automation) on a tracing project or dataset.
   *
   * The rule picks runs by filter and sampling rate, then evaluates them, adds them
   * to an annotation queue or dataset, or sends them to webhooks. Set exactly one of
   * session_id and dataset_id. Requires the rules:create permission.
   */
  createRule(body: EvaluatorCreateRuleParams, options?: RequestOptions): APIPromise<Evaluator> {
    return this._client.post('/api/v1/runs/rules', { body, ...options });
  }

  /**
   * Create a raven-1 trajectory model evaluator from its questions, and attach it to
   * a project to evaluate each thread's trajectory once the thread goes idle. Each
   * question's key becomes a feedback key. Requires an organization admin to turn on
   * raven-1.
   */
  createTrajectoryModel(
    body: EvaluatorCreateTrajectoryModelParams,
    options?: RequestOptions,
  ): APIPromise<Evaluator> {
    return this._client.post('/api/v1/runs/rules/trajectory-models', { body, ...options });
  }

  /**
   * List workspace rules in descending updated_at and id order. Filters combine with
   * AND. Pass next_cursor unchanged with the same filters to continue; concurrent
   * changes can affect later pages.
   */
  listV2(
    query: EvaluatorListV2Params | null | undefined = {},
    options?: RequestOptions,
  ): PagePromise<RulesItemsCursorGetPagination, Rule> {
    return this._client.getAPIList('/api/v2/runs/rules', ItemsCursorGetPagination<Rule>, {
      query,
      ...options,
    });
  }
}

export type RulesItemsCursorGetPagination = ItemsCursorGetPagination<Rule>;

export interface CodeEvaluatorTopLevel {
  code: string;

  advanced_features_enabled?: boolean;

  /**
   * Input provided to a code evaluator.
   */
  code_evaluator_input?:
    | 'thread'
    | 'all_messages'
    | 'human_ai_pairs'
    | 'first_human_last_ai'
    | 'trajectory'
    | null;

  language?: 'python' | 'javascript' | null;

  require_attachments?: boolean;
}

/**
 * Run rules schema.
 */
export interface Evaluator {
  id: string;

  created_at: string;

  display_name: string;

  evaluator_version: number;

  sampling_rate: number;

  tenant_id: string;

  updated_at: string;

  webhooks: Array<EvaluatorWebhook> | null;

  add_to_annotation_queue_id?: string | null;

  add_to_annotation_queue_name?: string | null;

  add_to_dataset_id?: string | null;

  add_to_dataset_name?: string | null;

  add_to_dataset_prefer_correction?: boolean;

  alerts?: Array<EvaluatorPagerdutyAlert> | null;

  alignment_annotation_queue_id?: string | null;

  backfill_completed_at?: string | null;

  backfill_error?: string | null;

  backfill_from?: string | null;

  backfill_id?: string | null;

  backfill_progress?: number | null;

  backfill_status?: string | null;

  code_evaluators?: Array<CodeEvaluatorTopLevel> | null;

  corrections_dataset_id?: string | null;

  dataset_id?: string | null;

  dataset_name?: string | null;

  disabled_reason?: string | null;

  /**
   * spend_limit if set; otherwise the organization's default evaluator spend limit,
   * once the rule has made its first evaluator call.
   */
  effective_spend_limit?: Evaluator.EffectiveSpendLimit | null;

  evaluator_id?: string | null;

  evaluator_name?: string | null;

  evaluator_type?: string | null;

  evaluators?: Array<EvaluatorTopLevel> | null;

  extend_annotation_queue_trace_retention?: boolean | null;

  extend_dataset_trace_retention?: boolean | null;

  extend_evaluator_trace_retention?: boolean | null;

  extend_only?: boolean;

  extend_webhook_trace_retention?: boolean | null;

  filter?: string | null;

  group_by?: 'thread_id' | 'trajectory_id' | null;

  include_extended_stats?: boolean;

  is_enabled?: boolean;

  is_managed_evaluator?: boolean;

  is_tracing_disabled?: boolean;

  num_few_shot_examples?: number | null;

  session_id?: string | null;

  session_name?: string | null;

  spend_limit?: Evaluator.SpendLimit | null;

  spend_usd?: number | null;

  thread_filter?: string | null;

  trace_count?: number | null;

  trace_filter?: string | null;

  transient?: boolean;

  tree_filter?: string | null;

  use_corrections_dataset?: boolean;
}

export namespace Evaluator {
  /**
   * spend_limit if set; otherwise the organization's default evaluator spend limit,
   * once the rule has made its first evaluator call.
   */
  export interface EffectiveSpendLimit {
    limit_usd: string;

    window: 'weekly';
  }

  export interface SpendLimit {
    limit_usd: string;

    window: 'weekly';
  }
}

export interface EvaluatorPagerdutyAlert {
  routing_key: string;

  /**
   * Enum for severity.
   */
  severity?: 'critical' | 'warning' | 'error' | 'info' | null;

  summary?: string | null;

  /**
   * Enum for alert types.
   */
  type?: 'pagerduty' | null;
}

export interface EvaluatorTopLevel {
  /**
   * Evaluator structured output schema.
   */
  structured: EvaluatorTopLevel.Structured;
}

export namespace EvaluatorTopLevel {
  /**
   * Evaluator structured output schema.
   */
  export interface Structured {
    hub_ref?: string | null;

    model?: { [key: string]: unknown } | null;

    playground_settings_id?: string | null;

    prompt?: Array<Array<unknown>> | null;

    /**
     * Output schema for the evaluator's feedback. Not accepted for decision-model
     * (TypeSafe or OpenAI Decisions) evaluators, whose schema comes from their
     * questions.
     */
    schema?: { [key: string]: unknown } | null;

    template_format?: string | null;

    variable_mapping?: { [key: string]: string } | null;
  }
}

export interface EvaluatorWebhook {
  url: string;

  headers?: { [key: string]: string } | null;
}

export interface Rule {
  id: string;

  add_to_dataset_prefer_correction: boolean;

  created_at: string;

  display_name: string;

  evaluator_version: number;

  extend_only: boolean;

  include_extended_stats: boolean;

  is_enabled: boolean;

  is_managed_evaluator: boolean;

  is_tracing_disabled: boolean;

  sampling_rate: number;

  tenant_id: string;

  transient: boolean;

  updated_at: string;

  use_corrections_dataset: boolean;

  add_to_annotation_queue_id?: string;

  add_to_annotation_queue_name?: string;

  add_to_dataset_id?: string;

  add_to_dataset_name?: string;

  alerts?: Array<Rule.Alert>;

  alignment_annotation_queue_id?: string;

  backfill_completed_at?: string;

  backfill_error?: string;

  backfill_from?: string;

  backfill_id?: string;

  backfill_progress?: number;

  backfill_status?: string;

  code_evaluators?: Array<Rule.CodeEvaluator>;

  corrections_dataset_id?: string;

  dataset_id?: string;

  dataset_name?: string;

  /**
   * DisabledReason says why LangSmith turned the rule off. "invalid_filter" means
   * the rule's filter uses syntax that is no longer supported; update the filter and
   * enable the rule again. Absent when the rule is enabled or was turned off by a
   * user.
   */
  disabled_reason?: string;

  effective_spend_limit?: Rule.EffectiveSpendLimit;

  evaluator_id?: string;

  evaluator_name?: string;

  evaluator_type?: string;

  evaluators?: Array<Rule.Evaluator>;

  extend_annotation_queue_trace_retention?: boolean;

  extend_dataset_trace_retention?: boolean;

  extend_evaluator_trace_retention?: boolean;

  extend_webhook_trace_retention?: boolean;

  filter?: string;

  group_by?: 'THREAD_ID' | 'TRAJECTORY_ID';

  num_few_shot_examples?: number;

  project_id?: string;

  project_name?: string;

  spend_limit?: Rule.SpendLimit;

  spend_usd?: number;

  thread_filter?: string;

  trace_count?: number;

  trace_filter?: string;

  tree_filter?: string;

  webhooks?: Array<Rule.Webhook>;
}

export namespace Rule {
  export interface Alert {
    routing_key: string;

    severity?: 'CRITICAL' | 'WARNING' | 'ERROR' | 'INFO';

    summary?: string;

    type?: 'PAGERDUTY';
  }

  export interface CodeEvaluator {
    code: string;

    require_attachments: boolean;

    advanced_features_enabled?: boolean;

    code_evaluator_input?:
      | 'THREAD'
      | 'ALL_MESSAGES'
      | 'HUMAN_AI_PAIRS'
      | 'FIRST_HUMAN_LAST_AI'
      | 'TRAJECTORY';

    language?: 'PYTHON' | 'JAVASCRIPT';
  }

  export interface EffectiveSpendLimit {
    limit_usd: string;

    window: 'WEEKLY';
  }

  export interface Evaluator {
    structured: Evaluator.Structured;
  }

  export namespace Evaluator {
    export interface Structured {
      hub_ref?: string;

      model?: { [key: string]: unknown };

      playground_settings_id?: string;

      prompt?: Array<Array<string>>;

      schema?: { [key: string]: unknown };

      template_format?: string;

      variable_mapping?: { [key: string]: string };
    }
  }

  export interface SpendLimit {
    limit_usd: string;

    window: 'WEEKLY';
  }

  export interface Webhook {
    url: string;

    headers?: { [key: string]: string };
  }
}

export type EvaluatorListResponse = Array<Evaluator>;

export interface EvaluatorListParams {
  id?: Array<string> | null;

  dataset_id?: string | null;

  evaluator_id?: string | null;

  include_backfill_progress?: boolean;

  name_contains?: string | null;

  session_id?: string | null;

  tag_value_id?: Array<string> | null;

  type?: 'session' | 'dataset' | null;
}

export interface EvaluatorCreateDecisionModelParams {
  /**
   * The evaluator's name.
   */
  display_name: string;

  /**
   * The prompt the model reads, as (role, template) pairs.
   */
  prompt: Array<Array<unknown>>;

  /**
   * The questions, keyed by feedback key, in the order to ask them.
   */
  questions: { [key: string]: EvaluatorCreateDecisionModelParams.Questions };

  /**
   * Call this endpoint directly instead of through the LangSmith gateway, with the
   * workspace's TYPESAFE_API_KEY or OPENAI_API_KEY secret. Required for
   * typesafe_compatible. For azure_openai_decisions, the Azure OpenAI resource
   * endpoint (required), called with the AZURE_OPENAI_API_KEY secret.
   */
  base_url?: string | null;

  /**
   * The dataset whose experiments to evaluate.
   */
  dataset_id?: string | null;

  /**
   * Only evaluate runs that match this filter.
   */
  filter?: string | null;

  /**
   * Set to thread_id to evaluate each thread once it goes idle, instead of each run.
   * Requires session_id. Decision models don't support trajectory_id.
   */
  group_by?: 'thread_id' | null;

  /**
   * How many times to retry a failed model call. openai_decisions and
   * azure_openai_decisions only.
   */
  max_retries?: number | null;

  /**
   * Defaults to jev-latest for typesafe and gpt-6-luna for openai_decisions. Use
   * semif-qwen3.5-4b for SemIf. For azure_openai_decisions, the deployment name
   * (required).
   */
  model?: string | null;

  /**
   * Headers sent with each model call. They are saved in the evaluator's prompt as
   * given, so do not put API keys here.
   */
  model_headers?: { [key: string]: string } | null;

  /**
   * A saved model configuration to start from: its model, endpoint, key and settings
   * apply unless set here.
   */
  playground_settings_id?: string | null;

  /**
   * typesafe for Jev and SemIf, typesafe_compatible for a TypeSafe-compatible
   * endpoint, openai_decisions, or azure_openai_decisions for the Decisions API on
   * an Azure OpenAI resource.
   */
  provider?: 'typesafe' | 'typesafe_compatible' | 'openai_decisions' | 'azure_openai_decisions';

  /**
   * The fraction of runs to evaluate.
   */
  sampling_rate?: number;

  /**
   * The tracing project to evaluate.
   */
  session_id?: string | null;

  template_format?: 'mustache' | 'f-string';

  /**
   * Seconds to wait for each model call. openai_decisions and azure_openai_decisions
   * only.
   */
  timeout_seconds?: number | null;

  /**
   * Maps the prompt's variables to run fields.
   */
  variable_mapping?: { [key: string]: string } | null;
}

export namespace EvaluatorCreateDecisionModelParams {
  /**
   * A question a decision model answers about each run.
   */
  export interface Questions {
    instructions: string;

    /**
     * noul: a yes/no question scored 0 to 1. choice: one of the options. score: one of
     * the levels, scored by position.
     */
    type: 'noul' | 'choice' | 'score';

    /**
     * 2 to 10 level names, lowest first. score only.
     */
    levels?: Array<string> | null;

    /**
     * What a no answer means. noul only; set both yes and no, or neither.
     */
    no?: string | null;

    /**
     * 2 to 255 option names, or names mapped to descriptions. choice only.
     */
    options?: Array<string> | { [key: string]: string | null } | null;

    /**
     * What a yes answer means. noul only; set both yes and no, or neither.
     */
    yes?: string | null;
  }
}

export interface EvaluatorCreateRuleParams {
  /**
   * Name of the rule.
   */
  display_name: string;

  /**
   * Fraction of matching runs the rule processes, from 0 to 1. 1 processes every
   * matching run; 0 processes none.
   */
  sampling_rate: number;

  /**
   * ID of an annotation queue to add matching runs to.
   */
  add_to_annotation_queue_id?: string | null;

  /**
   * ID of a dataset to add matching runs to as examples.
   */
  add_to_dataset_id?: string | null;

  /**
   * Whether examples added to add_to_dataset_id use a run's corrected output when it
   * has one. Needs add_to_dataset_id.
   */
  add_to_dataset_prefer_correction?: boolean;

  /**
   * No longer supported. A non-empty list is rejected.
   */
  alerts?: Array<EvaluatorPagerdutyAlert> | null;

  /**
   * Start time (RFC 3339) of a one-time backfill over runs that already exist. Unset
   * processes only runs that arrive after the rule is created. A backfill starts
   * only when the rule is created.
   */
  backfill_from?: string | null;

  /**
   * An inline code evaluator for the rule, as a list of one item with code and
   * language (python or javascript).
   */
  code_evaluators?: Array<CodeEvaluatorTopLevel> | null;

  /**
   * Whether to create an annotation queue for aligning the evaluator with human
   * judgments. Needs an LLM evaluator.
   */
  create_alignment_queue?: boolean;

  /**
   * ID of the dataset whose experiment runs the rule processes. Set exactly one of
   * session_id and dataset_id.
   */
  dataset_id?: string | null;

  /**
   * ID of an existing evaluator to attach to the rule, instead of an inline
   * evaluator.
   */
  evaluator_id?: string | null;

  /**
   * Version of the evaluator format. Ignored on create, where the server picks the
   * version; on update, unset keeps the stored version.
   */
  evaluator_version?: number | null;

  /**
   * An inline LLM-as-judge evaluator for the rule, as a list of one item with a
   * structured key (prompt, model, schema, variable_mapping). A rule has at most one
   * evaluator across evaluators, code_evaluators and evaluator_id.
   */
  evaluators?: Array<EvaluatorTopLevel> | null;

  /**
   * Whether traces the rule adds to an annotation queue upgrade to extended
   * retention. Unset means true, or false on a transient rule.
   */
  extend_annotation_queue_trace_retention?: boolean | null;

  /**
   * Whether traces the rule adds to a dataset upgrade to extended retention. Unset
   * means false.
   */
  extend_dataset_trace_retention?: boolean | null;

  /**
   * Whether traces the evaluator scores upgrade to extended retention. Needs an
   * evaluator; not allowed on dataset rules. On a project rule with an evaluator,
   * omitting it turns it on.
   */
  extend_evaluator_trace_retention?: boolean;

  /**
   * Whether the rule upgrades matching traces to extended retention. With no
   * evaluator or other action set, that is all it does.
   */
  extend_only?: boolean;

  /**
   * Whether traces the rule sends to a webhook upgrade to extended retention. Unset
   * means false.
   */
  extend_webhook_trace_retention?: boolean | null;

  /**
   * Run filter in the LangSmith filter query language, for example eq(is_root,
   * true). Only runs that match are processed. Empty matches every run.
   */
  filter?: string | null;

  /**
   * Process whole threads (thread_id) or agent trajectories (trajectory_id) instead
   * of each run. Unset processes each run. Ignored on dataset rules.
   */
  group_by?: 'thread_id' | 'trajectory_id' | null;

  /**
   * Whether to give the evaluator and webhooks per-type token and cost details for
   * each run. Not for thread or trajectory rules.
   */
  include_extended_stats?: boolean;

  /**
   * Whether the rule processes new runs. A disabled rule does nothing.
   */
  is_enabled?: boolean;

  /**
   * Whether to skip tracing the evaluator's own runs. Set to false to record each
   * evaluation as a trace.
   */
  is_tracing_disabled?: boolean;

  /**
   * How many examples from the corrections dataset to include in the evaluator
   * prompt. Used with use_corrections_dataset.
   */
  num_few_shot_examples?: number | null;

  /**
   * ID of the tracing project whose runs the rule processes. Set exactly one of
   * session_id and dataset_id.
   */
  session_id?: string | null;

  /**
   * Model spend cap for the rule's evaluator, with limit_usd and window (weekly).
   */
  spend_limit?: EvaluatorCreateRuleParams.SpendLimit | null;

  /**
   * Filter applied to threads. Only for rules with group_by set to thread_id or
   * trajectory_id.
   */
  thread_filter?: string | null;

  /**
   * Filter applied to the root run of each run's trace. Only runs whose trace root
   * matches are processed.
   */
  trace_filter?: string | null;

  /**
   * ID of an issue in the project that this rule's evaluator was created for.
   * Records the evaluator on the issue. Needs session_id.
   */
  tracer_session_issue_id?: string | null;

  /**
   * Whether the rule is a one-off backfill, deleted once it has processed the runs
   * up to its creation time.
   */
  transient?: boolean;

  /**
   * Filter applied to the other runs in each run's trace. Only runs whose trace
   * contains a matching run are processed.
   */
  tree_filter?: string | null;

  /**
   * Whether to store human corrections of the evaluator's feedback in a corrections
   * dataset and use them as few-shot examples. Needs an LLM evaluator with a single
   * feedback key.
   */
  use_corrections_dataset?: boolean;

  /**
   * Webhooks to POST matching runs to, each with a url and optional headers.
   */
  webhooks?: Array<EvaluatorWebhook> | null;
}

export namespace EvaluatorCreateRuleParams {
  /**
   * Model spend cap for the rule's evaluator, with limit_usd and window (weekly).
   */
  export interface SpendLimit {
    limit_usd: number | string;

    window: 'weekly';
  }
}

export interface EvaluatorCreateTrajectoryModelParams {
  /**
   * The evaluator's name.
   */
  display_name: string;

  /**
   * The questions, keyed by feedback key, in the order to ask them. Choice questions
   * take up to 16 options.
   */
  questions: { [key: string]: EvaluatorCreateTrajectoryModelParams.Questions };

  /**
   * The tracing project whose threads to evaluate.
   */
  session_id: string;

  /**
   * Only evaluate threads whose runs match this filter.
   */
  filter?: string | null;

  /**
   * The fraction of threads to evaluate.
   */
  sampling_rate?: number;
}

export namespace EvaluatorCreateTrajectoryModelParams {
  /**
   * A question a decision model answers about each run.
   */
  export interface Questions {
    instructions: string;

    /**
     * noul: a yes/no question scored 0 to 1. choice: one of the options. score: one of
     * the levels, scored by position.
     */
    type: 'noul' | 'choice' | 'score';

    /**
     * 2 to 10 level names, lowest first. score only.
     */
    levels?: Array<string> | null;

    /**
     * What a no answer means. noul only; set both yes and no, or neither.
     */
    no?: string | null;

    /**
     * 2 to 255 option names, or names mapped to descriptions. choice only.
     */
    options?: Array<string> | { [key: string]: string | null } | null;

    /**
     * What a yes answer means. noul only; set both yes and no, or neither.
     */
    yes?: string | null;
  }
}

export interface EvaluatorListV2Params extends ItemsCursorGetPaginationParams {
  /**
   * Rule UUIDs
   */
  id?: Array<string>;

  /**
   * Source dataset UUID
   */
  dataset_id?: string;

  /**
   * Linked evaluator UUID
   */
  evaluator_id?: string;

  /**
   * Include backfill progress
   */
  include_backfill_progress?: boolean;

  /**
   * Case-insensitive display-name pattern
   */
  name_contains?: string;

  /**
   * Source project UUID
   */
  project_id?: string;

  /**
   * Source must have every tag UUID
   */
  tag_value_id?: Array<string>;

  /**
   * Rule source type
   */
  type?: 'PROJECT' | 'DATASET';
}

export declare namespace Evaluators {
  export {
    type CodeEvaluatorTopLevel as CodeEvaluatorTopLevel,
    type Evaluator as Evaluator,
    type EvaluatorPagerdutyAlert as EvaluatorPagerdutyAlert,
    type EvaluatorTopLevel as EvaluatorTopLevel,
    type EvaluatorWebhook as EvaluatorWebhook,
    type Rule as Rule,
    type EvaluatorListResponse as EvaluatorListResponse,
    type RulesItemsCursorGetPagination as RulesItemsCursorGetPagination,
    type EvaluatorListParams as EvaluatorListParams,
    type EvaluatorCreateDecisionModelParams as EvaluatorCreateDecisionModelParams,
    type EvaluatorCreateRuleParams as EvaluatorCreateRuleParams,
    type EvaluatorCreateTrajectoryModelParams as EvaluatorCreateTrajectoryModelParams,
    type EvaluatorListV2Params as EvaluatorListV2Params,
  };
}
