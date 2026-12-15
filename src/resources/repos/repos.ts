// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../../core/resource';
import * as CommitsAPI from '../commits';
import * as DirectoriesAPI from './directories';
import {
  Directories,
  DirectoryCommitParams,
  DirectoryCommitResponse,
  DirectoryDeleteParams,
  DirectoryListParams,
  DirectoryListResponse,
  DirectorySelector,
  FileEntry,
} from './directories';
import { APIPromise } from '../../core/api-promise';
import { OffsetPaginationRepos, type OffsetPaginationReposParams, PagePromise } from '../../core/pagination';
import { RequestOptions } from '../../internal/request-options';
import { path } from '../../internal/utils/path';

export class Repos extends APIResource {
  directories: DirectoriesAPI.Directories = new DirectoriesAPI.Directories(this._client);

  /**
   * Create an empty repo in the current workspace.
   *
   * Push content to it with a commit. Returns 409 when the workspace already has a
   * repo with the same handle.
   *
   * @example
   * ```ts
   * const createRepoResponse = await client.repos.create({
   *   is_public: true,
   *   repo_handle: 'repo_handle',
   * });
   * ```
   */
  create(body: RepoCreateParams, options?: RequestOptions): APIPromise<CreateRepoResponse> {
    return this._client.post('/api/v1/repos', { body, ...options });
  }

  /**
   * Get a repo by owner and handle, with its likes, downloads and latest commit
   * hash.
   *
   * @example
   * ```ts
   * const getRepoResponse = await client.repos.retrieve(
   *   'repo',
   *   { owner: 'owner' },
   * );
   * ```
   */
  retrieve(repo: string, params: RepoRetrieveParams, options?: RequestOptions): APIPromise<GetRepoResponse> {
    const { owner } = params;
    return this._client.get(path`/api/v1/repos/${owner}/${repo}`, options);
  }

  /**
   * Update a repo's description, readme, tags, visibility, archive state or
   * restricted mode.
   *
   * Only the fields sent change; send at least one. Only repos in the current
   * workspace can be updated.
   *
   * @example
   * ```ts
   * const getRepoResponse = await client.repos.update('repo', {
   *   owner: 'owner',
   * });
   * ```
   */
  update(repo: string, params: RepoUpdateParams, options?: RequestOptions): APIPromise<GetRepoResponse> {
    const { owner, ...body } = params;
    return this._client.patch(path`/api/v1/repos/${owner}/${repo}`, { body, ...options });
  }

  /**
   * List the prompt, file, agent and skill repos the caller can read: the current
   * workspace's repos and public repos, sorted by likes by default. Only prompt
   * repos are returned unless repo_types is set, and archived repos are hidden
   * unless is_archived is set.
   *
   * @example
   * ```ts
   * // Automatically fetches more pages as needed.
   * for await (const repoWithLookups of client.repos.list()) {
   *   // ...
   * }
   * ```
   */
  list(
    params: RepoListParams | null | undefined = {},
    options?: RequestOptions,
  ): PagePromise<RepoWithLookupsOffsetPaginationRepos, RepoWithLookups> {
    const { single_repo_type, ...query } = params ?? {};
    return this._client.getAPIList('/api/v1/repos', OffsetPaginationRepos<RepoWithLookups>, {
      query: { repo_type: single_repo_type, ...query },
      ...options,
    });
  }

  /**
   * Delete a repo with all its commits and tags.
   *
   * Deleting a repo that does not exist succeeds. In restricted mode only the repo's
   * owners can delete it.
   *
   * @example
   * ```ts
   * const repo = await client.repos.delete('repo', {
   *   owner: 'owner',
   * });
   * ```
   */
  delete(repo: string, params: RepoDeleteParams, options?: RequestOptions): APIPromise<unknown> {
    const { owner } = params;
    return this._client.delete(path`/api/v1/repos/${owner}/${repo}`, options);
  }
}

export type RepoWithLookupsOffsetPaginationRepos = OffsetPaginationRepos<RepoWithLookups>;

export interface CreateRepoResponse {
  /**
   * All database fields for repos, plus helpful computed fields.
   */
  repo: RepoWithLookups;
}

export interface DemoConfig {
  examples: Array<{ [key: string]: unknown }>;

  message_index: number;

  metaprompt: { [key: string]: unknown };

  overall_feedback: string | null;
}

export type EPromptOptimizationAlgorithm = 'promptim' | 'demo';

export interface GetRepoResponse {
  /**
   * All database fields for repos, plus helpful computed fields.
   */
  repo: RepoWithLookups;
}

export interface PromptimConfig {
  auto_commit: boolean;

  dataset_name: string;

  dev_split: string | null;

  evaluators: Array<string>;

  message_index: number;

  num_epochs: number;

  task_description: string;

  test_split: string | null;

  train_split: string | null;
}

/**
 * All database fields for repos, plus helpful computed fields.
 */
export interface RepoWithLookups {
  id: string;

  created_at: string;

  full_name: string;

  is_archived: boolean;

  is_public: boolean;

  num_commits: number;

  num_downloads: number;

  num_likes: number;

  num_views: number;

  owner: string | null;

  repo_handle: string;

  repo_type: 'prompt' | 'file' | 'agent' | 'skill';

  tags: Array<string>;

  tenant_id: string;

  updated_at: string;

  commit_tags?: Array<string>;

  created_by?: string | null;

  description?: string | null;

  last_commit_hash?: string | null;

  /**
   * Response model for get_commit_manifest.
   */
  latest_commit_manifest?: CommitsAPI.CommitManifestResponse | null;

  liked_by_auth_user?: boolean | null;

  original_repo_full_name?: string | null;

  original_repo_id?: string | null;

  owners?: Array<RepoWithLookups.Owner> | null;

  readme?: string | null;

  restricted_mode?: boolean;

  source?: 'internal' | 'external' | null;

  upstream_repo_full_name?: string | null;

  upstream_repo_id?: string | null;
}

export namespace RepoWithLookups {
  /**
   * A repo owner with user details.
   *
   * Note: identity_id and email may be None when returned to users outside the
   * repo's tenant (PII protection).
   */
  export interface Owner {
    created_at: string;

    email: string | null;

    full_name: string | null;

    identity_id: string | null;

    ls_user_id: string;
  }
}

export type RepoDeleteResponse = unknown;

export interface RepoCreateParams {
  /**
   * Whether anyone can read the repo. Public repos are refused when the organization
   * disables public sharing.
   */
  is_public: boolean;

  /**
   * Name of the repo, unique in the workspace: lowercase letters, digits, hyphens
   * and underscores, starting with a letter.
   */
  repo_handle: string;

  /**
   * Short description of the repo.
   */
  description?: string | null;

  /**
   * Markdown readme shown on the repo page.
   */
  readme?: string | null;

  /**
   * Kind of repo: prompt (the default), file, agent or skill.
   */
  repo_type?: 'prompt' | 'file' | 'agent' | 'skill';

  /**
   * When true, only the repo's owners can manage its tags and owners or delete it.
   * The creator becomes the first owner.
   */
  restricted_mode?: boolean | null;

  /**
   * Where the repo comes from: internal or external.
   */
  source?: 'internal' | 'external' | null;

  /**
   * IDs of resource tag values to apply to the new repo. At most 100.
   */
  tag_value_ids?: Array<string> | null;

  /**
   * Free-form labels stored on the repo, for example a use case or model.
   */
  tags?: Array<string> | null;
}

export interface RepoRetrieveParams {
  /**
   * Handle of the workspace that owns the repo, or - for the current workspace.
   */
  owner: string;
}

export interface RepoUpdateParams {
  /**
   * Path param: Handle of the workspace that owns the repo, or - for the current
   * workspace.
   */
  owner: string;

  /**
   * Body param: New description. Omitted fields keep their current value.
   */
  description?: string | null;

  /**
   * Body param: Archive the repo (true) or restore it (false). Archived repos are
   * hidden from lists by default.
   */
  is_archived?: boolean | null;

  /**
   * Body param: Make the repo public or private. Changing it requires the
   * prompts:make-public permission.
   */
  is_public?: boolean | null;

  /**
   * Body param: New markdown readme.
   */
  readme?: string | null;

  /**
   * Body param: Turn restricted mode on or off. Turning it on requires the
   * prompts:tag permission; turning it off requires being an owner of the repo.
   */
  restricted_mode?: boolean | null;

  /**
   * Body param: Labels for the repo, replacing the current list.
   */
  tags?: Array<string> | null;
}

export interface RepoListParams extends OffsetPaginationReposParams {
  /**
   * When true, only repos with at least one published commit.
   */
  has_commits?: boolean | null;

  /**
   * Include each repo's owners.
   */
  include_owners?: boolean;

  /**
   * true returns only archived repos, allow returns archived and active repos, and
   * false (the default) only active ones.
   */
  is_archived?: 'true' | 'allow' | 'false' | null;

  /**
   * true returns only public repos and false only private ones. Omit for both.
   */
  is_public?: 'true' | 'false' | null;

  /**
   * Search text matched against the repo handle, description and owner handle. An
   * owner/repo value searches that owner's repos by name.
   */
  query?: string | null;

  /**
   * Single repo type to include. Use repo_types to pass several.
   */
  single_repo_type?: 'prompt' | 'file' | 'agent' | 'skill' | null;

  /**
   * Repo types to include: prompt, file, agent or skill. Defaults to prompt only.
   */
  repo_types?: Array<'prompt' | 'file' | 'agent' | 'skill'> | null;

  /**
   * Sort direction: asc or desc (the default).
   */
  sort_direction?: 'asc' | 'desc' | null;

  /**
   * Field to sort by: num_likes (the default), num_downloads, num_views, updated_at
   * or relevance.
   */
  sort_field?: 'num_likes' | 'num_downloads' | 'num_views' | 'updated_at' | 'relevance' | null;

  /**
   * Only repos with this source: internal or external.
   */
  source?: 'internal' | 'external' | null;

  /**
   * Only repos with these resource tag value IDs.
   */
  tag_value_id?: Array<string> | null;

  /**
   * Only repos that have every one of these tags (the repo's tags field, not
   * resource tags).
   */
  tags?: Array<string> | null;

  /**
   * Only repos owned by the workspace with this handle. Ignored when tenant_id is
   * set.
   */
  tenant_handle?: string | null;

  /**
   * Only repos owned by this workspace ID.
   */
  tenant_id?: string | null;

  /**
   * Only repos forked from the repo with this handle.
   */
  upstream_repo_handle?: string | null;

  /**
   * Owner handle of the repo given in upstream_repo_handle. Defaults to the current
   * workspace.
   */
  upstream_repo_owner?: string | null;

  /**
   * Include each repo's latest commit manifest.
   */
  with_latest_manifest?: boolean;
}

export interface RepoDeleteParams {
  /**
   * Handle of the workspace that owns the repo, or - for the current workspace.
   */
  owner: string;
}

Repos.Directories = Directories;

export declare namespace Repos {
  export {
    type CreateRepoResponse as CreateRepoResponse,
    type DemoConfig as DemoConfig,
    type EPromptOptimizationAlgorithm as EPromptOptimizationAlgorithm,
    type GetRepoResponse as GetRepoResponse,
    type PromptimConfig as PromptimConfig,
    type RepoWithLookups as RepoWithLookups,
    type RepoDeleteResponse as RepoDeleteResponse,
    type RepoWithLookupsOffsetPaginationRepos as RepoWithLookupsOffsetPaginationRepos,
    type RepoCreateParams as RepoCreateParams,
    type RepoRetrieveParams as RepoRetrieveParams,
    type RepoUpdateParams as RepoUpdateParams,
    type RepoListParams as RepoListParams,
    type RepoDeleteParams as RepoDeleteParams,
  };

  export {
    Directories as Directories,
    type DirectorySelector as DirectorySelector,
    type FileEntry as FileEntry,
    type DirectoryListResponse as DirectoryListResponse,
    type DirectoryCommitResponse as DirectoryCommitResponse,
    type DirectoryListParams as DirectoryListParams,
    type DirectoryDeleteParams as DirectoryDeleteParams,
    type DirectoryCommitParams as DirectoryCommitParams,
  };
}
