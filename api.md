# Shared

Types:

- <code><a href="./src/resources/shared.ts">QueryPatchEvent</a></code>
- <code><a href="./src/resources/shared.ts">QueryPatchOperation</a></code>

# Sql

Types:

- <code><a href="./src/resources/sql.ts">SqlQueryResponse</a></code>

Methods:

- <code title="post /v2/sql/query">client.sql.<a href="./src/resources/sql.ts">query</a>({ ...params }) -> SqlQueryResponse</code>

# ProductFeedback

Types:

- <code><a href="./src/resources/product-feedback.ts">ProductFeedbackCreateResponse</a></code>
- <code><a href="./src/resources/product-feedback.ts">ProductFeedbackRetrieveResponse</a></code>

Methods:

- <code title="post /api/v1/platform/product-feedbacks">client.productFeedback.<a href="./src/resources/product-feedback.ts">create</a>({ ...params }) -> ProductFeedbackCreateResponse</code>
- <code title="get /api/v1/platform/product-feedbacks/{id}">client.productFeedback.<a href="./src/resources/product-feedback.ts">retrieve</a>(id) -> ProductFeedbackRetrieveResponse</code>

# Agents

Types:

- <code><a href="./src/resources/agents.ts">Agent</a></code>

Methods:

- <code title="post /api/v1/agents">client.agents.<a href="./src/resources/agents.ts">create</a>({ ...params }) -> Agent</code>
- <code title="get /api/v1/agents/{agent_id}">client.agents.<a href="./src/resources/agents.ts">retrieve</a>(agentID, { ...params }) -> Agent</code>
- <code title="patch /api/v1/agents/{agent_id}">client.agents.<a href="./src/resources/agents.ts">update</a>(agentID, { ...params }) -> Agent</code>
- <code title="get /api/v1/agents">client.agents.<a href="./src/resources/agents.ts">list</a>({ ...params }) -> AgentsItemsCursorGetPagination</code>
- <code title="delete /api/v1/agents/{agent_id}">client.agents.<a href="./src/resources/agents.ts">delete</a>(agentID) -> void</code>

# Fleet

## Orgs

Types:

- <code><a href="./src/resources/fleet/orgs/orgs.ts">OrgListResponse</a></code>

Methods:

- <code title="get /v1/fleet/orgs">client.fleet.orgs.<a href="./src/resources/fleet/orgs/orgs.ts">list</a>({ ...params }) -> OrgListResponsesItemsCursorGetPagination</code>

### Tenants

Types:

- <code><a href="./src/resources/fleet/orgs/tenants.ts">TenantListResponse</a></code>

Methods:

- <code title="get /v1/fleet/orgs/{org_id}/tenants">client.fleet.orgs.tenants.<a href="./src/resources/fleet/orgs/tenants.ts">list</a>(orgID, { ...params }) -> TenantListResponsesItemsCursorGetPagination</code>

## Agents

Types:

- <code><a href="./src/resources/fleet/agents.ts">AgentRetrieveResponse</a></code>
- <code><a href="./src/resources/fleet/agents.ts">AgentListResponse</a></code>

Methods:

- <code title="get /v1/fleet/agents/{agent_id}">client.fleet.agents.<a href="./src/resources/fleet/agents.ts">retrieve</a>(agentID, { ...params }) -> AgentRetrieveResponse</code>
- <code title="get /v1/fleet/agents">client.fleet.agents.<a href="./src/resources/fleet/agents.ts">list</a>({ ...params }) -> AgentListResponsesItemsCursorGetPagination</code>

## Threads

Types:

- <code><a href="./src/resources/fleet/threads.ts">ThreadCreateResponse</a></code>
- <code><a href="./src/resources/fleet/threads.ts">ThreadRetrieveResponse</a></code>
- <code><a href="./src/resources/fleet/threads.ts">ThreadUpdateResponse</a></code>
- <code><a href="./src/resources/fleet/threads.ts">ThreadListResponse</a></code>
- <code><a href="./src/resources/fleet/threads.ts">ThreadActivateSandboxResponse</a></code>

Methods:

- <code title="post /v1/fleet/threads">client.fleet.threads.<a href="./src/resources/fleet/threads.ts">create</a>({ ...params }) -> ThreadCreateResponse</code>
- <code title="get /v1/fleet/threads/{thread_id}">client.fleet.threads.<a href="./src/resources/fleet/threads.ts">retrieve</a>(threadID, { ...params }) -> ThreadRetrieveResponse</code>
- <code title="patch /v1/fleet/threads/{thread_id}">client.fleet.threads.<a href="./src/resources/fleet/threads.ts">update</a>(threadID, { ...params }) -> ThreadUpdateResponse</code>
- <code title="get /v1/fleet/threads">client.fleet.threads.<a href="./src/resources/fleet/threads.ts">list</a>({ ...params }) -> ThreadListResponsesItemsCursorGetPagination</code>
- <code title="post /v1/fleet/threads/{thread_id}/sandbox-activation">client.fleet.threads.<a href="./src/resources/fleet/threads.ts">activateSandbox</a>(threadID) -> ThreadActivateSandboxResponse</code>

# Sessions

Types:

- <code><a href="./src/resources/sessions/sessions.ts">CustomChartsSection</a></code>
- <code><a href="./src/resources/sessions/sessions.ts">CustomChartsSectionRequest</a></code>
- <code><a href="./src/resources/sessions/sessions.ts">RunStatsGroupBy</a></code>
- <code><a href="./src/resources/sessions/sessions.ts">Session</a></code>
- <code><a href="./src/resources/sessions/sessions.ts">SessionFeedbackStat</a></code>
- <code><a href="./src/resources/sessions/sessions.ts">SessionSortableColumns</a></code>
- <code><a href="./src/resources/sessions/sessions.ts">TimedeltaInput</a></code>
- <code><a href="./src/resources/sessions/sessions.ts">TracerSession</a></code>
- <code><a href="./src/resources/sessions/sessions.ts">TracerSessionWithoutVirtualFields</a></code>
- <code><a href="./src/resources/sessions/sessions.ts">SessionDeleteManyResponse</a></code>
- <code><a href="./src/resources/sessions/sessions.ts">SessionResolveResponse</a></code>

Methods:

- <code title="post /api/v1/sessions">client.sessions.<a href="./src/resources/sessions/sessions.ts">create</a>({ ...params }) -> TracerSession</code>
- <code title="get /api/v1/sessions/{session_id}">client.sessions.<a href="./src/resources/sessions/sessions.ts">retrieve</a>(project_id, { ...params }) -> TracerSession</code>
- <code title="patch /api/v1/sessions/{session_id}">client.sessions.<a href="./src/resources/sessions/sessions.ts">update</a>(project_id, { ...params }) -> TracerSession</code>
- <code title="delete /api/v1/sessions/{session_id}">client.sessions.<a href="./src/resources/sessions/sessions.ts">delete</a>(project_id) -> void</code>
- <code title="post /api/v2/sessions">client.sessions.<a href="./src/resources/sessions/sessions.ts">createV2</a>({ ...params }) -> Session</code>
- <code title="post /api/v1/sessions/{session_id}/dashboard">client.sessions.<a href="./src/resources/sessions/sessions.ts">dashboard</a>(sessionID, { ...params }) -> CustomChartsSection</code>
- <code title="delete /api/v2/sessions">client.sessions.<a href="./src/resources/sessions/sessions.ts">deleteMany</a>({ ...params }) -> SessionDeleteManyResponse</code>
- <code title="delete /api/v2/sessions/{session_id}">client.sessions.<a href="./src/resources/sessions/sessions.ts">deleteV2</a>(sessionID) -> void</code>
- <code title="get /api/v2/sessions">client.sessions.<a href="./src/resources/sessions/sessions.ts">listV2</a>({ ...params }) -> SessionsItemsCursorGetPagination</code>
- <code title="get /api/v1/sessions/resolutions">client.sessions.<a href="./src/resources/sessions/sessions.ts">resolve</a>({ ...params }) -> SessionResolveResponse</code>
- <code title="get /api/v2/sessions/{session_id}">client.sessions.<a href="./src/resources/sessions/sessions.ts">retrieveV2</a>(sessionID, { ...params }) -> Session</code>
- <code title="patch /api/v2/sessions/{session_id}">client.sessions.<a href="./src/resources/sessions/sessions.ts">updateV2</a>(sessionID, { ...params }) -> Session</code>

## Views

Types:

- <code><a href="./src/resources/sessions/views.ts">FilterView</a></code>

Methods:

- <code title="get /api/v2/sessions/{session_id}/views">client.sessions.views.<a href="./src/resources/sessions/views.ts">list</a>(sessionID, { ...params }) -> FilterViewsItemsCursorGetPagination</code>

## Users

Types:

- <code><a href="./src/resources/sessions/users.ts">EndUser</a></code>

Methods:

- <code title="post /api/v1/platform/sessions/{session_id}/users">client.sessions.users.<a href="./src/resources/sessions/users.ts">create</a>(sessionID, { ...params }) -> EndUser</code>
- <code title="get /api/v1/platform/sessions/{session_id}/users/{user_id}">client.sessions.users.<a href="./src/resources/sessions/users.ts">retrieve</a>(userID, { ...params }) -> EndUser</code>
- <code title="patch /api/v1/platform/sessions/{session_id}/users/{user_id}">client.sessions.users.<a href="./src/resources/sessions/users.ts">update</a>(userID, { ...params }) -> EndUser</code>
- <code title="get /api/v1/platform/sessions/{session_id}/users">client.sessions.users.<a href="./src/resources/sessions/users.ts">list</a>(sessionID, { ...params }) -> EndUsersItemsCursorGetPagination</code>

# Datasets

Types:

- <code><a href="./src/resources/datasets/datasets.ts">DataType</a></code>
- <code><a href="./src/resources/datasets/datasets.ts">Dataset</a></code>
- <code><a href="./src/resources/datasets/datasets.ts">DatasetTransformation</a></code>
- <code><a href="./src/resources/datasets/datasets.ts">DatasetVersion</a></code>
- <code><a href="./src/resources/datasets/datasets.ts">FeedbackCreateCoreSchema</a></code>
- <code><a href="./src/resources/datasets/datasets.ts">SortByDatasetColumn</a></code>

Methods:

- <code title="get /api/v2/datasets">client.datasets.<a href="./src/resources/datasets/datasets.ts">listV2</a>({ ...params }) -> DatasetsItemsCursorGetPagination</code>

## Examples

Types:

- <code><a href="./src/resources/datasets/examples.ts">ExampleUpdateMetadataResponse</a></code>

Methods:

- <code title="delete /api/v1/platform/datasets/{dataset_id}/examples/{example_id}">client.datasets.examples.<a href="./src/resources/datasets/examples.ts">delete</a>(exampleID, { ...params }) -> void</code>
- <code title="patch /api/v1/platform/datasets/{dataset_id}/examples/metadata">client.datasets.examples.<a href="./src/resources/datasets/examples.ts">updateMetadata</a>(datasetID, { ...params }) -> ExampleUpdateMetadataResponse</code>

## ExperimentRuns

Types:

- <code><a href="./src/resources/datasets/experiment-runs.ts">ExperimentRunQueryResponse</a></code>

Methods:

- <code title="post /api/v2/datasets/{dataset_id}/experiment-runs">client.datasets.experimentRuns.<a href="./src/resources/datasets/experiment-runs.ts">query</a>(datasetID, { ...params }) -> ExperimentRunQueryResponsesItemsCursorPostPagination</code>

# Runs

Types:

- <code><a href="./src/resources/runs/runs.ts">ResponseBodyForRunsGenerateQuery</a></code>
- <code><a href="./src/resources/runs/runs.ts">Run</a></code>
- <code><a href="./src/resources/runs/runs.ts">RunIngest</a></code>
- <code><a href="./src/resources/runs/runs.ts">RunSchema</a></code>
- <code><a href="./src/resources/runs/runs.ts">RunSelectField</a></code>
- <code><a href="./src/resources/runs/runs.ts">RunStatsQueryParams</a></code>
- <code><a href="./src/resources/runs/runs.ts">RunType</a></code>
- <code><a href="./src/resources/runs/runs.ts">RunTypeEnum</a></code>
- <code><a href="./src/resources/runs/runs.ts">RunsFilterDataSourceTypeEnum</a></code>
- <code><a href="./src/resources/runs/runs.ts">RunGetURLResponse</a></code>

Methods:

- <code title="get /api/v2/runs/{run_id}/url">client.runs.<a href="./src/resources/runs/runs.ts">getURL</a>(runID, { ...params }) -> RunGetURLResponse</code>
- <code title="post /api/v2/runs/query">client.runs.<a href="./src/resources/runs/runs.ts">queryV2</a>({ ...params }) -> RunsItemsCursorPostPagination</code>
- <code title="get /api/v2/runs/{run_id}">client.runs.<a href="./src/resources/runs/runs.ts">retrieveV2</a>(runID, { ...params }) -> Run</code>

## Streaming

Types:

- <code><a href="./src/resources/runs/streaming.ts">StreamingQueryV2Response</a></code>

Methods:

- <code title="post /api/v2/runs/query">client.runs.streaming.<a href="./src/resources/runs/streaming.ts">queryV2</a>({ ...params }) -> StreamingQueryV2Response</code>

## Share

Types:

- <code><a href="./src/resources/runs/share.ts">ShareCreateResponse</a></code>

Methods:

- <code title="post /api/v2/runs/{run_id}/share">client.runs.share.<a href="./src/resources/runs/share.ts">create</a>(runID, { ...params }) -> ShareCreateResponse</code>
- <code title="delete /api/v2/runs/{trace_id}/share">client.runs.share.<a href="./src/resources/runs/share.ts">delete</a>(traceID, { ...params }) -> void</code>

## Users

Types:

- <code><a href="./src/resources/runs/users.ts">UserQueryResponse</a></code>

Methods:

- <code title="post /api/v2/runs/users/query">client.runs.users.<a href="./src/resources/runs/users.ts">query</a>({ ...params }) -> UserQueryResponse</code>

# Threads

Types:

- <code><a href="./src/resources/threads/threads.ts">Thread</a></code>
- <code><a href="./src/resources/threads/threads.ts">ThreadStats</a></code>
- <code><a href="./src/resources/threads/threads.ts">ThreadTrace</a></code>
- <code><a href="./src/resources/threads/threads.ts">ThreadAggregateStatsResponse</a></code>

Methods:

- <code title="post /api/v2/threads/stats">client.threads.<a href="./src/resources/threads/threads.ts">aggregateStats</a>({ ...params }) -> ThreadAggregateStatsResponse</code>
- <code title="get /api/v2/threads/{thread_id}/traces">client.threads.<a href="./src/resources/threads/threads.ts">listTraces</a>(threadID, { ...params }) -> ThreadTracesItemsCursorGetPagination</code>
- <code title="post /api/v2/threads/query">client.threads.<a href="./src/resources/threads/threads.ts">query</a>({ ...params }) -> ThreadsItemsCursorPostPagination</code>
- <code title="get /api/v2/threads/{thread_id}/stats">client.threads.<a href="./src/resources/threads/threads.ts">stats</a>(threadID, { ...params }) -> ThreadStats</code>

## Streaming

Types:

- <code><a href="./src/resources/threads/streaming.ts">StreamingQueryResponse</a></code>

Methods:

- <code title="post /api/v2/threads/query">client.threads.streaming.<a href="./src/resources/threads/streaming.ts">query</a>({ ...params }) -> StreamingQueryResponse</code>

## Share

Types:

- <code><a href="./src/resources/threads/share.ts">ShareCreateResponse</a></code>
- <code><a href="./src/resources/threads/share.ts">ShareRetrieveResponse</a></code>

Methods:

- <code title="post /api/v2/threads/{thread_id}/share">client.threads.share.<a href="./src/resources/threads/share.ts">create</a>(threadID, { ...params }) -> ShareCreateResponse</code>
- <code title="get /api/v2/threads/{thread_id}/share">client.threads.share.<a href="./src/resources/threads/share.ts">retrieve</a>(threadID, { ...params }) -> ShareRetrieveResponse</code>
- <code title="delete /api/v2/threads/{thread_id}/share">client.threads.share.<a href="./src/resources/threads/share.ts">delete</a>(threadID, { ...params }) -> void</code>

# Traces

Types:

- <code><a href="./src/resources/traces/traces.ts">Trace</a></code>
- <code><a href="./src/resources/traces/traces.ts">TraceAggregates</a></code>

Methods:

- <code title="get /api/v2/traces/{trace_id}/runs">client.traces.<a href="./src/resources/traces/traces.ts">listRuns</a>(traceID, { ...params }) -> RunsItemsCursorGetPagination</code>
- <code title="post /api/v2/traces/query">client.traces.<a href="./src/resources/traces/traces.ts">query</a>({ ...params }) -> TracesItemsCursorPostPagination</code>

## Streaming

Types:

- <code><a href="./src/resources/traces/streaming.ts">StreamingQueryResponse</a></code>

Methods:

- <code title="post /api/v2/traces/query">client.traces.streaming.<a href="./src/resources/traces/streaming.ts">query</a>({ ...params }) -> StreamingQueryResponse</code>

# AISearch

Types:

- <code><a href="./src/resources/ai-search.ts">AISearchParseResponse</a></code>

Methods:

- <code title="post /api/v2/ai-search/parse">client.aiSearch.<a href="./src/resources/ai-search.ts">parse</a>({ ...params }) -> AISearchParseResponse</code>

# Evaluators

Types:

- <code><a href="./src/resources/evaluators.ts">CodeEvaluatorTopLevel</a></code>
- <code><a href="./src/resources/evaluators.ts">Evaluator</a></code>
- <code><a href="./src/resources/evaluators.ts">EvaluatorPagerdutyAlert</a></code>
- <code><a href="./src/resources/evaluators.ts">EvaluatorTopLevel</a></code>
- <code><a href="./src/resources/evaluators.ts">EvaluatorWebhook</a></code>
- <code><a href="./src/resources/evaluators.ts">Rule</a></code>
- <code><a href="./src/resources/evaluators.ts">EvaluatorListResponse</a></code>

Methods:

- <code title="get /api/v1/runs/rules">client.evaluators.<a href="./src/resources/evaluators.ts">list</a>({ ...params }) -> EvaluatorListResponse</code>
- <code title="post /api/v1/runs/rules/decision-models">client.evaluators.<a href="./src/resources/evaluators.ts">createDecisionModel</a>({ ...params }) -> Evaluator</code>
- <code title="post /api/v1/runs/rules">client.evaluators.<a href="./src/resources/evaluators.ts">createRule</a>({ ...params }) -> Evaluator</code>
- <code title="post /api/v1/runs/rules/trajectory-models">client.evaluators.<a href="./src/resources/evaluators.ts">createTrajectoryModel</a>({ ...params }) -> Evaluator</code>
- <code title="get /api/v2/runs/rules">client.evaluators.<a href="./src/resources/evaluators.ts">listV2</a>({ ...params }) -> RulesItemsCursorGetPagination</code>

# OnlineEvaluators

Types:

- <code><a href="./src/resources/online-evaluators.ts">BulkDeleteEvaluatorFailedItem</a></code>
- <code><a href="./src/resources/online-evaluators.ts">BulkDeleteEvaluatorsResponse</a></code>
- <code><a href="./src/resources/online-evaluators.ts">CreateOnlineCodeEvaluatorRequest</a></code>
- <code><a href="./src/resources/online-evaluators.ts">CreateOnlineEvaluatorRequest</a></code>
- <code><a href="./src/resources/online-evaluators.ts">CreateOnlineEvaluatorResponse</a></code>
- <code><a href="./src/resources/online-evaluators.ts">CreateOnlineLlmEvaluatorRequest</a></code>
- <code><a href="./src/resources/online-evaluators.ts">GetOnlineEvaluatorSpendResponse</a></code>
- <code><a href="./src/resources/online-evaluators.ts">OnlineCodeEvaluator</a></code>
- <code><a href="./src/resources/online-evaluators.ts">OnlineEvaluator</a></code>
- <code><a href="./src/resources/online-evaluators.ts">OnlineEvaluatorRunRule</a></code>
- <code><a href="./src/resources/online-evaluators.ts">OnlineEvaluatorSpendDay</a></code>
- <code><a href="./src/resources/online-evaluators.ts">OnlineEvaluatorSpendGroup</a></code>
- <code><a href="./src/resources/online-evaluators.ts">OnlineEvaluatorType</a></code>
- <code><a href="./src/resources/online-evaluators.ts">OnlineLlmEvaluator</a></code>
- <code><a href="./src/resources/online-evaluators.ts">OnlineSpendLimit</a></code>
- <code><a href="./src/resources/online-evaluators.ts">UpdateOnlineCodeEvaluatorRequest</a></code>
- <code><a href="./src/resources/online-evaluators.ts">UpdateOnlineEvaluatorRequest</a></code>
- <code><a href="./src/resources/online-evaluators.ts">UpdateOnlineEvaluatorResponse</a></code>
- <code><a href="./src/resources/online-evaluators.ts">UpdateOnlineLlmEvaluatorRequest</a></code>

Methods:

- <code title="post /api/v1/platform/evaluators">client.onlineEvaluators.<a href="./src/resources/online-evaluators.ts">create</a>({ ...params }) -> CreateOnlineEvaluatorResponse</code>
- <code title="get /api/v1/platform/evaluators/{evaluator_id}">client.onlineEvaluators.<a href="./src/resources/online-evaluators.ts">retrieve</a>(evaluatorID) -> OnlineEvaluator</code>
- <code title="patch /api/v1/platform/evaluators/{evaluator_id}">client.onlineEvaluators.<a href="./src/resources/online-evaluators.ts">update</a>(evaluatorID, { ...params }) -> UpdateOnlineEvaluatorResponse</code>
- <code title="get /api/v1/platform/evaluators">client.onlineEvaluators.<a href="./src/resources/online-evaluators.ts">list</a>({ ...params }) -> OnlineEvaluatorsOffsetPaginationOnlineEvaluators</code>
- <code title="delete /api/v1/platform/evaluators/{evaluator_id}">client.onlineEvaluators.<a href="./src/resources/online-evaluators.ts">delete</a>(evaluatorID, { ...params }) -> void</code>
- <code title="delete /api/v1/platform/evaluators">client.onlineEvaluators.<a href="./src/resources/online-evaluators.ts">bulkDelete</a>({ ...params }) -> BulkDeleteEvaluatorsResponse</code>
- <code title="get /api/v1/platform/evaluators/spend">client.onlineEvaluators.<a href="./src/resources/online-evaluators.ts">spend</a>({ ...params }) -> GetOnlineEvaluatorSpendResponse</code>

# ModelPrices

Types:

- <code><a href="./src/resources/model-prices.ts">ModelPrice</a></code>

Methods:

- <code title="post /api/v1/orgs/current/model-price-map">client.modelPrices.<a href="./src/resources/model-prices.ts">create</a>({ ...params }) -> ModelPrice</code>
- <code title="get /api/v1/orgs/current/model-price-map/{id}">client.modelPrices.<a href="./src/resources/model-prices.ts">retrieve</a>(id) -> ModelPrice</code>
- <code title="put /api/v1/orgs/current/model-price-map/{id}">client.modelPrices.<a href="./src/resources/model-prices.ts">update</a>(id, { ...params }) -> ModelPrice</code>
- <code title="get /api/v1/orgs/current/model-price-map">client.modelPrices.<a href="./src/resources/model-prices.ts">list</a>({ ...params }) -> ModelPricesItemsCursorGetPagination</code>
- <code title="delete /api/v1/orgs/current/model-price-map/{id}">client.modelPrices.<a href="./src/resources/model-prices.ts">delete</a>(id) -> void</code>

# Public

## Runs

Types:

- <code><a href="./src/resources/public/runs.ts">RunQueryResponse</a></code>

Methods:

- <code title="get /api/v2/public/{share_token}/run/{run_id}">client.public.runs.<a href="./src/resources/public/runs.ts">retrieve</a>(runID, { ...params }) -> Run</code>
- <code title="post /api/v2/public/{share_token}/runs/query">client.public.runs.<a href="./src/resources/public/runs.ts">query</a>(shareToken, { ...params }) -> RunQueryResponse</code>

# AnnotationQueues

Types:

- <code><a href="./src/resources/annotation-queues/annotation-queues.ts">AnnotationQueueRubricItemSchema</a></code>
- <code><a href="./src/resources/annotation-queues/annotation-queues.ts">AnnotationQueueSchema</a></code>
- <code><a href="./src/resources/annotation-queues/annotation-queues.ts">AnnotationQueueSizeSchema</a></code>
- <code><a href="./src/resources/annotation-queues/annotation-queues.ts">RunSchemaWithAnnotationQueueInfo</a></code>
- <code><a href="./src/resources/annotation-queues/annotation-queues.ts">AnnotationQueueRetrieveResponse</a></code>
- <code><a href="./src/resources/annotation-queues/annotation-queues.ts">AnnotationQueueUpdateResponse</a></code>
- <code><a href="./src/resources/annotation-queues/annotation-queues.ts">AnnotationQueueDeleteResponse</a></code>
- <code><a href="./src/resources/annotation-queues/annotation-queues.ts">AnnotationQueueCreateRunStatusResponse</a></code>
- <code><a href="./src/resources/annotation-queues/annotation-queues.ts">AnnotationQueueExportResponse</a></code>
- <code><a href="./src/resources/annotation-queues/annotation-queues.ts">AnnotationQueuePopulateResponse</a></code>
- <code><a href="./src/resources/annotation-queues/annotation-queues.ts">AnnotationQueueRetrieveAnnotationQueuesResponse</a></code>
- <code><a href="./src/resources/annotation-queues/annotation-queues.ts">AnnotationQueueRetrieveQueuesResponse</a></code>

Methods:

- <code title="get /api/v1/annotation-queues/{queue_id}">client.annotationQueues.<a href="./src/resources/annotation-queues/annotation-queues.ts">retrieve</a>(queueID) -> AnnotationQueueRetrieveResponse</code>
- <code title="patch /api/v1/annotation-queues/{queue_id}">client.annotationQueues.<a href="./src/resources/annotation-queues/annotation-queues.ts">update</a>(queueID, { ...params }) -> unknown</code>
- <code title="delete /api/v1/annotation-queues/{queue_id}">client.annotationQueues.<a href="./src/resources/annotation-queues/annotation-queues.ts">delete</a>(queueID) -> unknown</code>
- <code title="post /api/v1/annotation-queues">client.annotationQueues.<a href="./src/resources/annotation-queues/annotation-queues.ts">annotationQueues</a>({ ...params }) -> AnnotationQueueSchema</code>
- <code title="post /api/v1/annotation-queues/status/{annotation_queue_run_id}">client.annotationQueues.<a href="./src/resources/annotation-queues/annotation-queues.ts">createRunStatus</a>(annotationQueueRunID, { ...params }) -> unknown</code>
- <code title="post /api/v1/annotation-queues/{queue_id}/export">client.annotationQueues.<a href="./src/resources/annotation-queues/annotation-queues.ts">export</a>(queueID, { ...params }) -> unknown</code>
- <code title="post /api/v1/annotation-queues/populate">client.annotationQueues.<a href="./src/resources/annotation-queues/annotation-queues.ts">populate</a>({ ...params }) -> unknown</code>
- <code title="get /api/v1/annotation-queues">client.annotationQueues.<a href="./src/resources/annotation-queues/annotation-queues.ts">retrieveAnnotationQueues</a>({ ...params }) -> AnnotationQueueRetrieveAnnotationQueuesResponsesOffsetPaginationTopLevelArray</code>
- <code title="get /api/v1/annotation-queues/{run_id}/queues">client.annotationQueues.<a href="./src/resources/annotation-queues/annotation-queues.ts">retrieveQueues</a>(runID) -> AnnotationQueueRetrieveQueuesResponse</code>
- <code title="get /api/v1/annotation-queues/{queue_id}/run/{index}">client.annotationQueues.<a href="./src/resources/annotation-queues/annotation-queues.ts">retrieveRun</a>(index, { ...params }) -> RunSchemaWithAnnotationQueueInfo</code>
- <code title="get /api/v1/annotation-queues/{queue_id}/size">client.annotationQueues.<a href="./src/resources/annotation-queues/annotation-queues.ts">retrieveSize</a>(queueID, { ...params }) -> AnnotationQueueSizeSchema</code>
- <code title="get /api/v1/annotation-queues/{queue_id}/total_archived">client.annotationQueues.<a href="./src/resources/annotation-queues/annotation-queues.ts">retrieveTotalArchived</a>(queueID, { ...params }) -> AnnotationQueueSizeSchema</code>
- <code title="get /api/v1/annotation-queues/{queue_id}/total_size">client.annotationQueues.<a href="./src/resources/annotation-queues/annotation-queues.ts">retrieveTotalSize</a>(queueID) -> AnnotationQueueSizeSchema</code>

## Runs

Types:

- <code><a href="./src/resources/annotation-queues/runs.ts">RunCreateResponse</a></code>
- <code><a href="./src/resources/annotation-queues/runs.ts">RunUpdateResponse</a></code>
- <code><a href="./src/resources/annotation-queues/runs.ts">RunListResponse</a></code>
- <code><a href="./src/resources/annotation-queues/runs.ts">RunCreateByKeyResponse</a></code>
- <code><a href="./src/resources/annotation-queues/runs.ts">RunDeleteAllResponse</a></code>
- <code><a href="./src/resources/annotation-queues/runs.ts">RunDeleteQueueResponse</a></code>

Methods:

- <code title="post /api/v1/annotation-queues/{queue_id}/runs">client.annotationQueues.runs.<a href="./src/resources/annotation-queues/runs.ts">create</a>(queueID, [ ...body ]) -> RunCreateResponse</code>
- <code title="patch /api/v1/annotation-queues/{queue_id}/runs/{queue_run_id}">client.annotationQueues.runs.<a href="./src/resources/annotation-queues/runs.ts">update</a>(queueRunID, { ...params }) -> unknown</code>
- <code title="get /api/v1/annotation-queues/{queue_id}/runs">client.annotationQueues.runs.<a href="./src/resources/annotation-queues/runs.ts">list</a>(queueID, { ...params }) -> RunListResponse</code>
- <code title="post /api/v1/annotation-queues/{queue_id}/runs/by-key">client.annotationQueues.runs.<a href="./src/resources/annotation-queues/runs.ts">createByKey</a>(queueID, [ ...body ]) -> RunCreateByKeyResponse</code>
- <code title="post /api/v1/annotation-queues/{queue_id}/runs/delete">client.annotationQueues.runs.<a href="./src/resources/annotation-queues/runs.ts">deleteAll</a>(queueID, { ...params }) -> unknown</code>
- <code title="delete /api/v1/annotation-queues/{queue_id}/runs/{queue_run_id}">client.annotationQueues.runs.<a href="./src/resources/annotation-queues/runs.ts">deleteQueue</a>(queueRunID, { ...params }) -> unknown</code>

## Items

Types:

- <code><a href="./src/resources/annotation-queues/items.ts">AnnotationQueueItemAgreementState</a></code>
- <code><a href="./src/resources/annotation-queues/items.ts">AnnotationQueueItemAnswer</a></code>
- <code><a href="./src/resources/annotation-queues/items.ts">AnnotationQueueItemKeyReviews</a></code>
- <code><a href="./src/resources/annotation-queues/items.ts">ItemCreateResponse</a></code>
- <code><a href="./src/resources/annotation-queues/items.ts">ItemUpdateResponse</a></code>
- <code><a href="./src/resources/annotation-queues/items.ts">ItemListResponse</a></code>
- <code><a href="./src/resources/annotation-queues/items.ts">ItemCreateStatusResponse</a></code>
- <code><a href="./src/resources/annotation-queues/items.ts">ItemDeleteAllResponse</a></code>
- <code><a href="./src/resources/annotation-queues/items.ts">ItemRetrieveCountResponse</a></code>
- <code><a href="./src/resources/annotation-queues/items.ts">ItemRetrievePlacementResponse</a></code>
- <code><a href="./src/resources/annotation-queues/items.ts">ItemRetrieveReviewsResponse</a></code>
- <code><a href="./src/resources/annotation-queues/items.ts">ItemSetFinalResponse</a></code>

Methods:

- <code title="post /api/v1/platform/annotation-queues/{queue_id}/items">client.annotationQueues.items.<a href="./src/resources/annotation-queues/items.ts">create</a>(queueID, { ...params }) -> ItemCreateResponse</code>
- <code title="patch /api/v1/platform/annotation-queues/{queue_id}/items/{item_id}">client.annotationQueues.items.<a href="./src/resources/annotation-queues/items.ts">update</a>(itemID, { ...params }) -> ItemUpdateResponse</code>
- <code title="get /api/v1/platform/annotation-queues/{queue_id}/items">client.annotationQueues.items.<a href="./src/resources/annotation-queues/items.ts">list</a>(queueID, { ...params }) -> ItemListResponsesItemsBidirectionalCursorGetPagination</code>
- <code title="delete /api/v1/platform/annotation-queues/{queue_id}/items/{item_id}/finals/{key}">client.annotationQueues.items.<a href="./src/resources/annotation-queues/items.ts">clearFinal</a>(key, { ...params }) -> void</code>
- <code title="post /api/v1/platform/annotation-queues/items/{queue_item_id}/status">client.annotationQueues.items.<a href="./src/resources/annotation-queues/items.ts">createStatus</a>(queueItemID, { ...params }) -> ItemCreateStatusResponse</code>
- <code title="post /api/v1/platform/annotation-queues/{queue_id}/items/delete">client.annotationQueues.items.<a href="./src/resources/annotation-queues/items.ts">deleteAll</a>(queueID, { ...params }) -> ItemDeleteAllResponse</code>
- <code title="get /api/v1/platform/annotation-queues/{queue_id}/items/count">client.annotationQueues.items.<a href="./src/resources/annotation-queues/items.ts">retrieveCount</a>(queueID, { ...params }) -> ItemRetrieveCountResponse</code>
- <code title="get /api/v1/platform/annotation-queues/{queue_id}/items/{item_id}/placement">client.annotationQueues.items.<a href="./src/resources/annotation-queues/items.ts">retrievePlacement</a>(itemID, { ...params }) -> ItemRetrievePlacementResponse</code>
- <code title="get /api/v1/platform/annotation-queues/{queue_id}/items/{item_id}/reviews">client.annotationQueues.items.<a href="./src/resources/annotation-queues/items.ts">retrieveReviews</a>(itemID, { ...params }) -> ItemRetrieveReviewsResponse</code>
- <code title="put /api/v1/platform/annotation-queues/{queue_id}/items/{item_id}/finals/{key}">client.annotationQueues.items.<a href="./src/resources/annotation-queues/items.ts">setFinal</a>(key, { ...params }) -> ItemSetFinalResponse</code>
- <code title="put /api/v1/platform/annotation-queues/{queue_id}/items/{item_id}/reviews/{key}">client.annotationQueues.items.<a href="./src/resources/annotation-queues/items.ts">setReview</a>(key, { ...params }) -> AnnotationQueueItemKeyReviews</code>

## Reviewers

Types:

- <code><a href="./src/resources/annotation-queues/reviewers.ts">ReviewerCreateResponse</a></code>
- <code><a href="./src/resources/annotation-queues/reviewers.ts">ReviewerListResponse</a></code>

Methods:

- <code title="post /api/v1/platform/annotation-queues/{queue_id}/reviewers">client.annotationQueues.reviewers.<a href="./src/resources/annotation-queues/reviewers.ts">create</a>(queueID, { ...params }) -> ReviewerCreateResponse</code>
- <code title="get /api/v1/platform/annotation-queues/{queue_id}/reviewers">client.annotationQueues.reviewers.<a href="./src/resources/annotation-queues/reviewers.ts">list</a>(queueID, { ...params }) -> ReviewerListResponsesItemsCursorGetPagination</code>
- <code title="delete /api/v1/platform/annotation-queues/{queue_id}/reviewers/{identity_id}">client.annotationQueues.reviewers.<a href="./src/resources/annotation-queues/reviewers.ts">delete</a>(identityID, { ...params }) -> void</code>

# PromptWebhooks

Types:

- <code><a href="./src/resources/prompt-webhooks.ts">PromptWebhook</a></code>
- <code><a href="./src/resources/prompt-webhooks.ts">PromptWebhookListResponse</a></code>
- <code><a href="./src/resources/prompt-webhooks.ts">PromptWebhookTestResponse</a></code>

Methods:

- <code title="post /api/v1/prompt-webhooks">client.promptWebhooks.<a href="./src/resources/prompt-webhooks.ts">create</a>({ ...params }) -> PromptWebhook</code>
- <code title="get /api/v1/prompt-webhooks/{webhook_id}">client.promptWebhooks.<a href="./src/resources/prompt-webhooks.ts">retrieve</a>(webhookID) -> PromptWebhook</code>
- <code title="patch /api/v1/prompt-webhooks/{webhook_id}">client.promptWebhooks.<a href="./src/resources/prompt-webhooks.ts">update</a>(webhookID, { ...params }) -> PromptWebhook</code>
- <code title="get /api/v1/prompt-webhooks">client.promptWebhooks.<a href="./src/resources/prompt-webhooks.ts">list</a>() -> PromptWebhookListResponse</code>
- <code title="delete /api/v1/prompt-webhooks/{webhook_id}">client.promptWebhooks.<a href="./src/resources/prompt-webhooks.ts">delete</a>(webhookID) -> void</code>
- <code title="post /api/v1/prompt-webhooks/test">client.promptWebhooks.<a href="./src/resources/prompt-webhooks.ts">test</a>({ ...params }) -> PromptWebhookTestResponse</code>

# DataPlanes

Types:

- <code><a href="./src/resources/data-planes.ts">AwsDataPlaneCreateRequest</a></code>
- <code><a href="./src/resources/data-planes.ts">AzureDataPlaneCreateRequest</a></code>
- <code><a href="./src/resources/data-planes.ts">DataPlane</a></code>
- <code><a href="./src/resources/data-planes.ts">GcpDataPlaneCreateRequest</a></code>
- <code><a href="./src/resources/data-planes.ts">DataPlaneListResponse</a></code>

Methods:

- <code title="post /orgs/current/data-planes">client.dataPlanes.<a href="./src/resources/data-planes.ts">create</a>({ ...params }) -> DataPlane</code>
- <code title="get /orgs/current/data-planes/{id}">client.dataPlanes.<a href="./src/resources/data-planes.ts">retrieve</a>(id) -> DataPlane</code>
- <code title="patch /orgs/current/data-planes/{id}">client.dataPlanes.<a href="./src/resources/data-planes.ts">update</a>(id, { ...params }) -> DataPlane</code>
- <code title="get /orgs/current/data-planes">client.dataPlanes.<a href="./src/resources/data-planes.ts">list</a>({ ...params }) -> DataPlaneListResponse</code>
- <code title="delete /orgs/current/data-planes/{id}">client.dataPlanes.<a href="./src/resources/data-planes.ts">delete</a>(id) -> DataPlane</code>

# Info

Types:

- <code><a href="./src/resources/info.ts">InfoListResponse</a></code>

Methods:

- <code title="get /api/v1/info">client.info.<a href="./src/resources/info.ts">list</a>() -> InfoListResponse</code>

# WorkspaceSecrets

Types:

- <code><a href="./src/resources/workspace-secrets.ts">WorkspaceSecret</a></code>

Methods:

- <code title="get /api/v2/workspaces/current/secrets">client.workspaceSecrets.<a href="./src/resources/workspace-secrets.ts">list</a>({ ...params }) -> WorkspaceSecretsItemsCursorGetPagination</code>
- <code title="delete /api/v1/workspaces/current/secrets/{key}">client.workspaceSecrets.<a href="./src/resources/workspace-secrets.ts">delete</a>(key) -> void</code>
- <code title="put /api/v1/workspaces/current/secrets/{key}">client.workspaceSecrets.<a href="./src/resources/workspace-secrets.ts">upsert</a>(key, { ...params }) -> WorkspaceSecret</code>

# WorkspaceTags

Types:

- <code><a href="./src/resources/workspace-tags/workspace-tags.ts">TagKeyWithValues</a></code>
- <code><a href="./src/resources/workspace-tags/workspace-tags.ts">WorkspaceTagListResponse</a></code>

Methods:

- <code title="get /api/v1/workspaces/current/tags">client.workspaceTags.<a href="./src/resources/workspace-tags/workspace-tags.ts">list</a>({ ...params }) -> WorkspaceTagListResponse</code>

## Keys

Types:

- <code><a href="./src/resources/workspace-tags/keys/keys.ts">TagKey</a></code>
- <code><a href="./src/resources/workspace-tags/keys/keys.ts">KeyListResponse</a></code>

Methods:

- <code title="post /api/v1/workspaces/current/tag-keys">client.workspaceTags.keys.<a href="./src/resources/workspace-tags/keys/keys.ts">create</a>({ ...params }) -> TagKey</code>
- <code title="get /api/v1/workspaces/current/tag-keys/{tag_key_id}">client.workspaceTags.keys.<a href="./src/resources/workspace-tags/keys/keys.ts">retrieve</a>(tagKeyID) -> TagKey</code>
- <code title="patch /api/v1/workspaces/current/tag-keys/{tag_key_id}">client.workspaceTags.keys.<a href="./src/resources/workspace-tags/keys/keys.ts">update</a>(tagKeyID, { ...params }) -> TagKey</code>
- <code title="get /api/v1/workspaces/current/tag-keys">client.workspaceTags.keys.<a href="./src/resources/workspace-tags/keys/keys.ts">list</a>() -> KeyListResponse</code>
- <code title="delete /api/v1/workspaces/current/tag-keys/{tag_key_id}">client.workspaceTags.keys.<a href="./src/resources/workspace-tags/keys/keys.ts">delete</a>(tagKeyID) -> void</code>

### Values

Types:

- <code><a href="./src/resources/workspace-tags/keys/values.ts">TagValue</a></code>
- <code><a href="./src/resources/workspace-tags/keys/values.ts">ValueListResponse</a></code>

Methods:

- <code title="post /api/v1/workspaces/current/tag-keys/{tag_key_id}/tag-values">client.workspaceTags.keys.values.<a href="./src/resources/workspace-tags/keys/values.ts">create</a>(tagKeyID, { ...params }) -> TagValue</code>
- <code title="get /api/v1/workspaces/current/tag-keys/{tag_key_id}/tag-values/{tag_value_id}">client.workspaceTags.keys.values.<a href="./src/resources/workspace-tags/keys/values.ts">retrieve</a>(tagValueID, { ...params }) -> TagValue</code>
- <code title="patch /api/v1/workspaces/current/tag-keys/{tag_key_id}/tag-values/{tag_value_id}">client.workspaceTags.keys.values.<a href="./src/resources/workspace-tags/keys/values.ts">update</a>(tagValueID, { ...params }) -> TagValue</code>
- <code title="get /api/v1/workspaces/current/tag-keys/{tag_key_id}/tag-values">client.workspaceTags.keys.values.<a href="./src/resources/workspace-tags/keys/values.ts">list</a>(tagKeyID) -> ValueListResponse</code>
- <code title="delete /api/v1/workspaces/current/tag-keys/{tag_key_id}/tag-values/{tag_value_id}">client.workspaceTags.keys.values.<a href="./src/resources/workspace-tags/keys/values.ts">delete</a>(tagValueID, { ...params }) -> void</code>

# AuditLogs

Types:

- <code><a href="./src/resources/audit-logs.ts">AuditLogListResponse</a></code>
- <code><a href="./src/resources/audit-logs.ts">AuditLogListOperationsResponse</a></code>

Methods:

- <code title="get /api/v1/audit-logs">client.auditLogs.<a href="./src/resources/audit-logs.ts">list</a>({ ...params }) -> AuditLogListResponsesItemsCursorLegacyGetPagination</code>
- <code title="get /api/v1/audit-logs/operations">client.auditLogs.<a href="./src/resources/audit-logs.ts">listOperations</a>() -> AuditLogListOperationsResponse</code>

# UserGroups

Types:

- <code><a href="./src/resources/user-groups/user-groups.ts">UserGroup</a></code>
- <code><a href="./src/resources/user-groups/user-groups.ts">UserGroupListResponse</a></code>

Methods:

- <code title="post /api/v1/platform/orgs/current/user-groups">client.userGroups.<a href="./src/resources/user-groups/user-groups.ts">create</a>({ ...params }) -> UserGroup</code>
- <code title="get /api/v1/platform/orgs/current/user-groups/{user_group_id}">client.userGroups.<a href="./src/resources/user-groups/user-groups.ts">retrieve</a>(userGroupID) -> UserGroup</code>
- <code title="patch /api/v1/platform/orgs/current/user-groups/{user_group_id}">client.userGroups.<a href="./src/resources/user-groups/user-groups.ts">update</a>(userGroupID, { ...params }) -> UserGroup</code>
- <code title="get /api/v1/platform/orgs/current/user-groups">client.userGroups.<a href="./src/resources/user-groups/user-groups.ts">list</a>({ ...params }) -> UserGroupListResponsesItemsCursorGetPagination</code>
- <code title="delete /api/v1/platform/orgs/current/user-groups/{user_group_id}">client.userGroups.<a href="./src/resources/user-groups/user-groups.ts">delete</a>(userGroupID) -> void</code>

## Members

Types:

- <code><a href="./src/resources/user-groups/members.ts">MemberListResponse</a></code>
- <code><a href="./src/resources/user-groups/members.ts">MemberAddResponse</a></code>
- <code><a href="./src/resources/user-groups/members.ts">MemberListWorkspaceResponse</a></code>

Methods:

- <code title="get /api/v1/platform/orgs/current/user-groups/{user_group_id}/members">client.userGroups.members.<a href="./src/resources/user-groups/members.ts">list</a>(userGroupID, { ...params }) -> MemberListResponsesItemsCursorGetPagination</code>
- <code title="delete /api/v1/platform/orgs/current/user-groups/{user_group_id}/members/{identity_id}">client.userGroups.members.<a href="./src/resources/user-groups/members.ts">delete</a>(identityID, { ...params }) -> void</code>
- <code title="post /api/v1/platform/orgs/current/user-groups/{user_group_id}/members">client.userGroups.members.<a href="./src/resources/user-groups/members.ts">add</a>(userGroupID, { ...params }) -> MemberAddResponse</code>
- <code title="get /api/v1/platform/orgs/current/user-groups/{user_group_id}/workspace-members">client.userGroups.members.<a href="./src/resources/user-groups/members.ts">listWorkspace</a>(userGroupID, { ...params }) -> MemberListWorkspaceResponsesItemsCursorGetPagination</code>

## AccessPolicies

Types:

- <code><a href="./src/resources/user-groups/access-policies.ts">UserGroupAccessPolicy</a></code>

Methods:

- <code title="get /api/v1/platform/orgs/current/user-groups/{user_group_id}/access-policies">client.userGroups.accessPolicies.<a href="./src/resources/user-groups/access-policies.ts">list</a>(userGroupID, { ...params }) -> UserGroupAccessPoliciesItemsCursorGetPagination</code>
- <code title="delete /api/v1/platform/orgs/current/user-groups/{user_group_id}/access-policies/{access_policy_id}">client.userGroups.accessPolicies.<a href="./src/resources/user-groups/access-policies.ts">delete</a>(accessPolicyID, { ...params }) -> void</code>
- <code title="post /api/v1/platform/orgs/current/user-groups/{user_group_id}/access-policies">client.userGroups.accessPolicies.<a href="./src/resources/user-groups/access-policies.ts">attach</a>(userGroupID, { ...params }) -> UserGroupAccessPolicy</code>

## Workspaces

Types:

- <code><a href="./src/resources/user-groups/workspaces.ts">UserGroupWorkspaceGrant</a></code>

Methods:

- <code title="post /api/v1/platform/orgs/current/user-groups/{user_group_id}/workspaces">client.userGroups.workspaces.<a href="./src/resources/user-groups/workspaces.ts">create</a>(userGroupID, { ...params }) -> UserGroupWorkspaceGrant</code>
- <code title="get /api/v1/platform/orgs/current/user-groups/{user_group_id}/workspaces/{workspace_id}">client.userGroups.workspaces.<a href="./src/resources/user-groups/workspaces.ts">retrieve</a>(workspaceID, { ...params }) -> UserGroupWorkspaceGrant</code>
- <code title="patch /api/v1/platform/orgs/current/user-groups/{user_group_id}/workspaces/{workspace_id}">client.userGroups.workspaces.<a href="./src/resources/user-groups/workspaces.ts">update</a>(workspaceID, { ...params }) -> UserGroupWorkspaceGrant</code>
- <code title="get /api/v1/platform/orgs/current/user-groups/{user_group_id}/workspaces">client.userGroups.workspaces.<a href="./src/resources/user-groups/workspaces.ts">list</a>(userGroupID, { ...params }) -> UserGroupWorkspaceGrantsItemsCursorGetPagination</code>
- <code title="delete /api/v1/platform/orgs/current/user-groups/{user_group_id}/workspaces/{workspace_id}">client.userGroups.workspaces.<a href="./src/resources/user-groups/workspaces.ts">delete</a>(workspaceID, { ...params }) -> void</code>

# Repos

Types:

- <code><a href="./src/resources/repos/repos.ts">CreateRepoResponse</a></code>
- <code><a href="./src/resources/repos/repos.ts">DemoConfig</a></code>
- <code><a href="./src/resources/repos/repos.ts">EPromptOptimizationAlgorithm</a></code>
- <code><a href="./src/resources/repos/repos.ts">GetRepoResponse</a></code>
- <code><a href="./src/resources/repos/repos.ts">PromptimConfig</a></code>
- <code><a href="./src/resources/repos/repos.ts">RepoWithLookups</a></code>
- <code><a href="./src/resources/repos/repos.ts">RepoDeleteResponse</a></code>

Methods:

- <code title="post /api/v1/repos">client.repos.<a href="./src/resources/repos/repos.ts">create</a>({ ...params }) -> CreateRepoResponse</code>
- <code title="get /api/v1/repos/{owner}/{repo}">client.repos.<a href="./src/resources/repos/repos.ts">retrieve</a>(repo, { ...params }) -> GetRepoResponse</code>
- <code title="patch /api/v1/repos/{owner}/{repo}">client.repos.<a href="./src/resources/repos/repos.ts">update</a>(repo, { ...params }) -> GetRepoResponse</code>
- <code title="get /api/v1/repos">client.repos.<a href="./src/resources/repos/repos.ts">list</a>({ ...params }) -> RepoWithLookupsOffsetPaginationRepos</code>
- <code title="delete /api/v1/repos/{owner}/{repo}">client.repos.<a href="./src/resources/repos/repos.ts">delete</a>(repo, { ...params }) -> unknown</code>

## Directories

Types:

- <code><a href="./src/resources/repos/directories.ts">DirectorySelector</a></code>
- <code><a href="./src/resources/repos/directories.ts">FileEntry</a></code>
- <code><a href="./src/resources/repos/directories.ts">DirectoryListResponse</a></code>
- <code><a href="./src/resources/repos/directories.ts">DirectoryCommitResponse</a></code>

Methods:

- <code title="get /api/v1/platform/hub/repos/{owner}/{repo}/directories">client.repos.directories.<a href="./src/resources/repos/directories.ts">list</a>(repo, { ...params }) -> DirectoryListResponse</code>
- <code title="delete /api/v1/platform/hub/repos/{owner}/{repo}/directories">client.repos.directories.<a href="./src/resources/repos/directories.ts">delete</a>(repo, { ...params }) -> void</code>
- <code title="post /api/v1/platform/hub/repos/{owner}/{repo}/directories/commits">client.repos.directories.<a href="./src/resources/repos/directories.ts">commit</a>(repo, { ...params }) -> DirectoryCommitResponse</code>

# Commits

Types:

- <code><a href="./src/resources/commits.ts">CommitManifestResponse</a></code>
- <code><a href="./src/resources/commits.ts">CommitWithLookups</a></code>
- <code><a href="./src/resources/commits.ts">CommitCreateResponse</a></code>
- <code><a href="./src/resources/commits.ts">CommitRetrieveResponse</a></code>

Methods:

- <code title="post /api/v1/commits/{owner}/{repo}">client.commits.<a href="./src/resources/commits.ts">create</a>(repo, { ...params }) -> CommitCreateResponse</code>
- <code title="get /api/v1/commits/{owner}/{repo}/{commit}">client.commits.<a href="./src/resources/commits.ts">retrieve</a>(commit, { ...params }) -> CommitRetrieveResponse</code>
- <code title="get /api/v1/commits/{owner}/{repo}">client.commits.<a href="./src/resources/commits.ts">list</a>(repo, { ...params }) -> CommitWithLookupsOffsetPaginationCommits</code>

# TracingViews

Types:

- <code><a href="./src/resources/tracing-views.ts">TracingView</a></code>

Methods:

- <code title="post /api/v1/platform/tracing-views">client.tracingViews.<a href="./src/resources/tracing-views.ts">create</a>({ ...params }) -> TracingView</code>
- <code title="get /api/v1/platform/tracing-views/{view_id}">client.tracingViews.<a href="./src/resources/tracing-views.ts">retrieve</a>(viewID) -> TracingView</code>
- <code title="patch /api/v1/platform/tracing-views/{view_id}">client.tracingViews.<a href="./src/resources/tracing-views.ts">update</a>(viewID, { ...params }) -> TracingView</code>
- <code title="get /api/v1/platform/tracing-views">client.tracingViews.<a href="./src/resources/tracing-views.ts">list</a>({ ...params }) -> TracingViewsItemsCursorGetPagination</code>
- <code title="delete /api/v1/platform/tracing-views/{view_id}">client.tracingViews.<a href="./src/resources/tracing-views.ts">delete</a>(viewID) -> void</code>

# Issues

Types:

- <code><a href="./src/resources/issues.ts">Issue</a></code>

Methods:

- <code title="get /api/v1/platform/issues/{id}">client.issues.<a href="./src/resources/issues.ts">retrieve</a>(id, { ...params }) -> Issue</code>
- <code title="get /api/v1/platform/issues">client.issues.<a href="./src/resources/issues.ts">list</a>({ ...params }) -> IssuesOffsetPaginationIssues</code>

# Sandboxes

Types:

- <code><a href="./src/resources/sandboxes/sandboxes.ts">DownloadURLResponse</a></code>
- <code><a href="./src/resources/sandboxes/sandboxes.ts">ProxyConfig</a></code>
- <code><a href="./src/resources/sandboxes/sandboxes.ts">SandboxListResponse</a></code>
- <code><a href="./src/resources/sandboxes/sandboxes.ts">SandboxMountConfig</a></code>
- <code><a href="./src/resources/sandboxes/sandboxes.ts">SandboxResponse</a></code>
- <code><a href="./src/resources/sandboxes/sandboxes.ts">SandboxStatusResponse</a></code>
- <code><a href="./src/resources/sandboxes/sandboxes.ts">ServiceURLResponse</a></code>
- <code><a href="./src/resources/sandboxes/sandboxes.ts">SnapshotListResponse</a></code>
- <code><a href="./src/resources/sandboxes/sandboxes.ts">SnapshotResponse</a></code>
- <code><a href="./src/resources/sandboxes/sandboxes.ts">SandboxListUsageCostsResponse</a></code>
- <code><a href="./src/resources/sandboxes/sandboxes.ts">SandboxRetrieveUsageResponse</a></code>

Methods:

- <code title="get /api/v2/sandboxes/usage/costs">client.sandboxes.<a href="./src/resources/sandboxes/sandboxes.ts">listUsageCosts</a>({ ...params }) -> SandboxListUsageCostsResponsesItemsCursorGetPagination</code>
- <code title="get /api/v2/sandboxes/usage">client.sandboxes.<a href="./src/resources/sandboxes/sandboxes.ts">retrieveUsage</a>() -> SandboxRetrieveUsageResponse</code>

## Commands

Types:

- <code><a href="./src/resources/sandboxes/commands.ts">CommandCreateResponse</a></code>

Methods:

- <code title="post /api/v2/sandboxes/{sandbox_id}/commands">client.sandboxes.commands.<a href="./src/resources/sandboxes/commands.ts">create</a>(sandboxID, { ...params }) -> CommandCreateResponse</code>

## CommandHistory

Types:

- <code><a href="./src/resources/sandboxes/command-history.ts">CommandHistory</a></code>
- <code><a href="./src/resources/sandboxes/command-history.ts">CommandHistoryQueryResponse</a></code>
- <code><a href="./src/resources/sandboxes/command-history.ts">CommandHistoryRetrieveOutputResponse</a></code>

Methods:

- <code title="get /api/v2/sandboxes/{sandbox_id}/commands/{command_id}">client.sandboxes.commandHistory.<a href="./src/resources/sandboxes/command-history.ts">retrieve</a>(commandID, { ...params }) -> CommandHistory</code>
- <code title="post /api/v2/sandboxes/{sandbox_id}/commands/query">client.sandboxes.commandHistory.<a href="./src/resources/sandboxes/command-history.ts">query</a>(sandboxID, { ...params }) -> CommandHistoryQueryResponse</code>
- <code title="get /api/v2/sandboxes/{sandbox_id}/commands/{command_id}/output">client.sandboxes.commandHistory.<a href="./src/resources/sandboxes/command-history.ts">retrieveOutput</a>(commandID, { ...params }) -> CommandHistoryRetrieveOutputResponse</code>

## NetworkLogs

Types:

- <code><a href="./src/resources/sandboxes/network-logs.ts">NetworkActivity</a></code>
- <code><a href="./src/resources/sandboxes/network-logs.ts">NetworkLogQueryResponse</a></code>

Methods:

- <code title="get /api/v2/sandboxes/{sandbox_id}/network-logs/{activity_id}">client.sandboxes.networkLogs.<a href="./src/resources/sandboxes/network-logs.ts">retrieve</a>(activityID, { ...params }) -> NetworkActivity</code>
- <code title="post /api/v2/sandboxes/{sandbox_id}/network-logs/query">client.sandboxes.networkLogs.<a href="./src/resources/sandboxes/network-logs.ts">query</a>(sandboxID, { ...params }) -> NetworkLogQueryResponse</code>

## Boxes

Types:

- <code><a href="./src/resources/sandboxes/boxes.ts">BoxBatchDeleteResponse</a></code>
- <code><a href="./src/resources/sandboxes/boxes.ts">BoxListServiceURLsResponse</a></code>

Methods:

- <code title="post /api/v2/sandboxes/boxes">client.sandboxes.boxes.<a href="./src/resources/sandboxes/boxes.ts">create</a>({ ...params }) -> SandboxResponse</code>
- <code title="get /api/v2/sandboxes/boxes/{name}">client.sandboxes.boxes.<a href="./src/resources/sandboxes/boxes.ts">retrieve</a>(name) -> SandboxResponse</code>
- <code title="patch /api/v2/sandboxes/boxes/{name}">client.sandboxes.boxes.<a href="./src/resources/sandboxes/boxes.ts">update</a>(name, { ...params }) -> SandboxResponse</code>
- <code title="get /api/v2/sandboxes/boxes">client.sandboxes.boxes.<a href="./src/resources/sandboxes/boxes.ts">list</a>({ ...params }) -> SandboxResponsesItemsCursorGetPagination</code>
- <code title="delete /api/v2/sandboxes/boxes/{name}">client.sandboxes.boxes.<a href="./src/resources/sandboxes/boxes.ts">delete</a>(name) -> void</code>
- <code title="post /api/v2/sandboxes/boxes/batch-delete">client.sandboxes.boxes.<a href="./src/resources/sandboxes/boxes.ts">batchDelete</a>({ ...params }) -> BoxBatchDeleteResponse</code>
- <code title="post /api/v2/sandboxes/boxes/{name}/snapshot">client.sandboxes.boxes.<a href="./src/resources/sandboxes/boxes.ts">createSnapshot</a>(name, { ...params }) -> SnapshotResponse</code>
- <code title="delete /api/v2/sandboxes/boxes/{name}/service-urls">client.sandboxes.boxes.<a href="./src/resources/sandboxes/boxes.ts">deleteServiceURL</a>(name, { ...params }) -> void</code>
- <code title="post /api/v2/sandboxes/boxes/{name}/download-url">client.sandboxes.boxes.<a href="./src/resources/sandboxes/boxes.ts">generateDownloadURL</a>(name, { ...params }) -> DownloadURLResponse</code>
- <code title="post /api/v2/sandboxes/boxes/{name}/service-url">client.sandboxes.boxes.<a href="./src/resources/sandboxes/boxes.ts">generateServiceURL</a>(name, { ...params }) -> ServiceURLResponse</code>
- <code title="get /api/v2/sandboxes/boxes/{name}/status">client.sandboxes.boxes.<a href="./src/resources/sandboxes/boxes.ts">getStatus</a>(name) -> SandboxStatusResponse</code>
- <code title="get /api/v2/sandboxes/boxes/{name}/service-urls">client.sandboxes.boxes.<a href="./src/resources/sandboxes/boxes.ts">listServiceURLs</a>(name, { ...params }) -> BoxListServiceURLsResponsesItemsCursorGetPagination</code>
- <code title="post /api/v2/sandboxes/boxes/{name}/start">client.sandboxes.boxes.<a href="./src/resources/sandboxes/boxes.ts">start</a>(name) -> SandboxResponse</code>
- <code title="post /api/v2/sandboxes/boxes/{name}/stop">client.sandboxes.boxes.<a href="./src/resources/sandboxes/boxes.ts">stop</a>(name) -> void</code>

## Volumes

Types:

- <code><a href="./src/resources/sandboxes/volumes.ts">VolumeResponse</a></code>

Methods:

- <code title="post /api/v2/sandboxes/volumes">client.sandboxes.volumes.<a href="./src/resources/sandboxes/volumes.ts">create</a>({ ...params }) -> VolumeResponse</code>
- <code title="get /api/v2/sandboxes/volumes/{volume}">client.sandboxes.volumes.<a href="./src/resources/sandboxes/volumes.ts">retrieve</a>(volume) -> VolumeResponse</code>
- <code title="patch /api/v2/sandboxes/volumes/{volume}">client.sandboxes.volumes.<a href="./src/resources/sandboxes/volumes.ts">update</a>(volume, { ...params }) -> VolumeResponse</code>
- <code title="get /api/v2/sandboxes/volumes">client.sandboxes.volumes.<a href="./src/resources/sandboxes/volumes.ts">list</a>({ ...params }) -> VolumeResponsesItemsCursorGetPagination</code>
- <code title="delete /api/v2/sandboxes/volumes/{volume}">client.sandboxes.volumes.<a href="./src/resources/sandboxes/volumes.ts">delete</a>(volume) -> void</code>
- <code title="post /api/v2/sandboxes/volumes/{volume}/clone">client.sandboxes.volumes.<a href="./src/resources/sandboxes/volumes.ts">clone</a>(volume, { ...params }) -> VolumeResponse</code>

## Registries

Types:

- <code><a href="./src/resources/sandboxes/registries.ts">RegistryListResponse</a></code>
- <code><a href="./src/resources/sandboxes/registries.ts">RegistryResponse</a></code>

Methods:

- <code title="post /api/v2/sandboxes/registries">client.sandboxes.registries.<a href="./src/resources/sandboxes/registries.ts">create</a>({ ...params }) -> RegistryResponse</code>
- <code title="get /api/v2/sandboxes/registries/{name}">client.sandboxes.registries.<a href="./src/resources/sandboxes/registries.ts">retrieve</a>(name) -> RegistryResponse</code>
- <code title="patch /api/v2/sandboxes/registries/{name}">client.sandboxes.registries.<a href="./src/resources/sandboxes/registries.ts">update</a>(name, { ...params }) -> RegistryResponse</code>
- <code title="get /api/v2/sandboxes/registries">client.sandboxes.registries.<a href="./src/resources/sandboxes/registries.ts">list</a>({ ...params }) -> RegistryListResponse</code>
- <code title="delete /api/v2/sandboxes/registries/{name}">client.sandboxes.registries.<a href="./src/resources/sandboxes/registries.ts">delete</a>(name) -> void</code>

## Snapshots

Types:

- <code><a href="./src/resources/sandboxes/snapshots.ts">SnapshotRetrieveByNameResponse</a></code>

Methods:

- <code title="post /api/v2/sandboxes/snapshots">client.sandboxes.snapshots.<a href="./src/resources/sandboxes/snapshots.ts">create</a>({ ...params }) -> SnapshotResponse</code>
- <code title="get /api/v2/sandboxes/snapshots/{snapshot_id}">client.sandboxes.snapshots.<a href="./src/resources/sandboxes/snapshots.ts">retrieve</a>(snapshotID) -> SnapshotResponse</code>
- <code title="get /api/v2/sandboxes/snapshots">client.sandboxes.snapshots.<a href="./src/resources/sandboxes/snapshots.ts">list</a>({ ...params }) -> SnapshotResponsesItemsCursorGetPagination</code>
- <code title="delete /api/v2/sandboxes/snapshots/{snapshot_id}">client.sandboxes.snapshots.<a href="./src/resources/sandboxes/snapshots.ts">delete</a>(snapshotID) -> void</code>
- <code title="get /api/v2/sandboxes/snapshots-by-name/{name}">client.sandboxes.snapshots.<a href="./src/resources/sandboxes/snapshots.ts">retrieveByName</a>(name) -> SnapshotRetrieveByNameResponse</code>
