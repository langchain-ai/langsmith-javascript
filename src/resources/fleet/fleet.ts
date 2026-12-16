// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../../core/resource';
import * as AgentsAPI from './agents';
import {
  AgentListParams,
  AgentListResponse,
  AgentListResponsesItemsCursorGetPagination,
  AgentRetrieveParams,
  AgentRetrieveResponse,
  Agents,
} from './agents';
import * as ThreadsAPI from './threads';
import {
  ThreadActivateSandboxResponse,
  ThreadCreateParams,
  ThreadCreateResponse,
  ThreadListParams,
  ThreadListResponse,
  ThreadListResponsesItemsCursorGetPagination,
  ThreadRetrieveParams,
  ThreadRetrieveResponse,
  ThreadUpdateParams,
  ThreadUpdateResponse,
  Threads,
} from './threads';
import * as OrgsAPI from './orgs/orgs';
import { OrgListParams, OrgListResponse, OrgListResponsesItemsCursorGetPagination, Orgs } from './orgs/orgs';

export class Fleet extends APIResource {
  orgs: OrgsAPI.Orgs = new OrgsAPI.Orgs(this._client);
  agents: AgentsAPI.Agents = new AgentsAPI.Agents(this._client);
  threads: ThreadsAPI.Threads = new ThreadsAPI.Threads(this._client);
}

Fleet.Orgs = Orgs;
Fleet.Agents = Agents;
Fleet.Threads = Threads;

export declare namespace Fleet {
  export {
    Orgs as Orgs,
    type OrgListResponse as OrgListResponse,
    type OrgListResponsesItemsCursorGetPagination as OrgListResponsesItemsCursorGetPagination,
    type OrgListParams as OrgListParams,
  };

  export {
    Agents as Agents,
    type AgentRetrieveResponse as AgentRetrieveResponse,
    type AgentListResponse as AgentListResponse,
    type AgentListResponsesItemsCursorGetPagination as AgentListResponsesItemsCursorGetPagination,
    type AgentRetrieveParams as AgentRetrieveParams,
    type AgentListParams as AgentListParams,
  };

  export {
    Threads as Threads,
    type ThreadCreateResponse as ThreadCreateResponse,
    type ThreadRetrieveResponse as ThreadRetrieveResponse,
    type ThreadUpdateResponse as ThreadUpdateResponse,
    type ThreadListResponse as ThreadListResponse,
    type ThreadActivateSandboxResponse as ThreadActivateSandboxResponse,
    type ThreadListResponsesItemsCursorGetPagination as ThreadListResponsesItemsCursorGetPagination,
    type ThreadCreateParams as ThreadCreateParams,
    type ThreadRetrieveParams as ThreadRetrieveParams,
    type ThreadUpdateParams as ThreadUpdateParams,
    type ThreadListParams as ThreadListParams,
  };
}
