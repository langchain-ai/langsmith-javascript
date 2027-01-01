# Changelog

## [0.16.4](https://github.com/langchain-ai/langsmith-javascript/compare/v0.16.3...v0.16.4) (2027-01-01)


### Features

* **sandbox-deployments:** share one sandbox per environment and run task tools on the platform ([288444a](https://github.com/langchain-ai/langsmith-javascript/commit/288444a4db19857e8d520d3c2c0f935ee55a6001))
* **sandboxes:** add detached command start with keep-alive and signed exit webhooks ([592a187](https://github.com/langchain-ai/langsmith-javascript/commit/592a187093e633a46ada873e350bd53d3a812e91))


### Bug Fixes

* **agent-auth:** keep connect links right when a principal has several accounts ([e76dba1](https://github.com/langchain-ai/langsmith-javascript/commit/e76dba1da057a7e48df6aa3ecc2583e6ba4d10e5))


### Chores

* **deps-dev:** bump the minor-and-patch group across 1 directory with 18 updates ([46bc341](https://github.com/langchain-ai/langsmith-javascript/commit/46bc341edf768071b1c86c9e3f058ec87db9675c))
* **deps-dev:** bump the minor-and-patch group across 1 directory with 21 updates ([c49edbd](https://github.com/langchain-ai/langsmith-javascript/commit/c49edbd47f1e26c964d429bc7debae7f77f8dd26))


### Build System

* **deps:** bump js-yaml from 4.3.2 to 4.3.3 in /sdks/javascript ([b88859a](https://github.com/langchain-ai/langsmith-javascript/commit/b88859a5ecaccfd5ac0f7f47b2d6e4f16b0355a3))
* **deps:** bump minimatch from 11.0.10 to 11.0.25 in /sdks/javascript ([c3060af](https://github.com/langchain-ai/langsmith-javascript/commit/c3060af9acd4208e8482aa5e00b53fd41dbd456f))
* **deps:** bump mongoose from 9.13.2 to 9.13.5 in /sdks/javascript ([dc34c55](https://github.com/langchain-ai/langsmith-javascript/commit/dc34c55ad28d3e4671e475bebb9bbda4dfbf2a97))
* **deps:** bump tar from 8.1.4 to 8.2.1 in /sdks/javascript ([16238bb](https://github.com/langchain-ai/langsmith-javascript/commit/16238bba7e4fcd57c50c1aa61bc628f2d878f6a3))
* **deps:** bump ws from 8.23.0 to 8.23.2 in /sdks/javascript/internal/environment_tests/test-deepagent-compat ([9010841](https://github.com/langchain-ai/langsmith-javascript/commit/9010841993b605083a055260746dfd0c923c7280))
* **deps:** bump ws from 8.23.0 to 8.23.2 in /sdks/javascript/internal/environment_tests/test-exports-vite ([b761418](https://github.com/langchain-ai/langsmith-javascript/commit/b761418cc29c8322902804a7c4fd96fb2b87bdd7))
* **deps:** bump ws from 8.23.0 to 8.23.2 in /sdks/javascript/internal/environment_tests/test-exports-webpack ([590a075](https://github.com/langchain-ai/langsmith-javascript/commit/590a075642265cc466ffcd6a173f4110e8faaf6d))
* **deps:** deduplicate compatible pnpm resolutions across four workspaces ([576123d](https://github.com/langchain-ai/langsmith-javascript/commit/576123dbe45f555160d9bb8b22f939ead57e32e9))
* **deps:** remove unused JavaScript SDK development dependencies ([3d4c87b](https://github.com/langchain-ai/langsmith-javascript/commit/3d4c87b4f7b9e50975402c5f685f91b0f65fddac))
* **deps:** trim transitive dependencies with Socket overrides ([7789f27](https://github.com/langchain-ai/langsmith-javascript/commit/7789f27036bc5ab43074f4347c92654e8466d0f8))
* **sdks:** bump ws in /sdks/javascript/internal/environment_tests/test-exports-metro ([424103c](https://github.com/langchain-ai/langsmith-javascript/commit/424103cdbe0e0cc10920e78ccbdfa2327f53a51c))

## [0.16.3](https://github.com/langchain-ai/langsmith-javascript/compare/v0.16.2...v0.16.3) (2026-12-29)


### Features

* **agent-auth:** issue agent access tokens for federated agents ([9cf036c](https://github.com/langchain-ai/langsmith-javascript/commit/9cf036ce6cffe00779dabde143a357c8eb9efc57))
* **azure:** add the PROD and DEV tier to Azure data planes ([183edce](https://github.com/langchain-ai/langsmith-javascript/commit/183edce3dbc0230409ce1db3c88790f767c13591))
* **azure:** make sandboxes opt-in on Azure BYOC data planes ([d1e89c3](https://github.com/langchain-ai/langsmith-javascript/commit/d1e89c3035f01c007014dc91812a9180686a4066))
* **datasets:** publish example_filter in the API docs, SDKs and /info ([a07fd9b](https://github.com/langchain-ai/langsmith-javascript/commit/a07fd9b25bbe10fd27e17e89eef8f15d61e7688a))
* **fleet:** return each agent's tracing project from the Fleet agents API ([c2e7d0d](https://github.com/langchain-ai/langsmith-javascript/commit/c2e7d0d0e985d8f545aacede52edeaf6f48f7824))
* **mda:** use Agent Auth for Studio GitHub setup behind feature flag ([e9a09f9](https://github.com/langchain-ai/langsmith-javascript/commit/e9a09f90d683828cf2da4ab4763a8fa20212861f))
* **redaction:** persist project redaction settings and ignore rule paths ([34cff34](https://github.com/langchain-ai/langsmith-javascript/commit/34cff343011342b3d2aa29dae2c4eefc0d5f097e))
* **sdks:** accept session_id when creating presigned feedback tokens ([0111a8d](https://github.com/langchain-ai/langsmith-javascript/commit/0111a8d76223a9379bc0f66166e9567b1f556753))
* **sdks:** share runs through v2 when session and trace ids are given ([5fd6c2c](https://github.com/langchain-ai/langsmith-javascript/commit/5fd6c2c9cc01abfa8228e96ccf1ddb2328ca5d35))
* **tracing:** expose custom views in the CLI ([170648c](https://github.com/langchain-ai/langsmith-javascript/commit/170648cae92e19825e9f265d5fde1cd980971510))


### Bug Fixes

* exclude sensitive settings from SDK trace metadata ([b9c214a](https://github.com/langchain-ai/langsmith-javascript/commit/b9c214aab86097fa40f2d9b215dff4ebf6a6d4a8))
* **gateway:** block workspace secrets sent outside their allowed hosts by default ([96ed2b5](https://github.com/langchain-ai/langsmith-javascript/commit/96ed2b5cf4e03a3aff0d1490b664f534df1bc6e4))
* **js:** keep the optional ws package out of the main client's imports ([9f827e8](https://github.com/langchain-ai/langsmith-javascript/commit/9f827e8c86dad718d6163b4d85e01e8b2243a3e9))
* **sdk-js:** record Gemini tool IDs in JavaScript traces ([39b298d](https://github.com/langchain-ai/langsmith-javascript/commit/39b298dd7abaf3172df4e871663b8d69bd63f337))
* **sdk:** price OpenAI Agents SDK responses at their service tier ([19094a6](https://github.com/langchain-ai/langsmith-javascript/commit/19094a6d2c7156749005b5e4496d1be7310a9d2e))
* **sdk:** Validate Share Tokens Before Listing Shared Examples ([cb43b73](https://github.com/langchain-ai/langsmith-javascript/commit/cb43b73472252a2cfe379686c9ddff3aa4c9ca09))


### Documentation

* **runs:** document v2 runs query time bounds and 401-day limit ([0cd159e](https://github.com/langchain-ai/langsmith-javascript/commit/0cd159eada3bdca886b9b57e21ab2179e9095d4f))


### Build System

* **deps-dev:** bump eslint from 9.39.1 to 10.17.0 in /sdks/javascript ([8499672](https://github.com/langchain-ai/langsmith-javascript/commit/84996722462c118b670295cd1c0ad50125c4ef05))
* **deps-dev:** bump msw from 2.15.0 to 3.0.10 in /sdks/javascript ([2a7f1a3](https://github.com/langchain-ai/langsmith-javascript/commit/2a7f1a3d2037635ecb04eb5cb7eea70a4ab7e631))
* **deps:** bump hono from 4.13.16 to 4.13.26 in /sdks/javascript ([9ca5c93](https://github.com/langchain-ai/langsmith-javascript/commit/9ca5c93200abd09aae4697e18cc99676e56d59e4))

## [0.16.2](https://github.com/langchain-ai/langsmith-javascript/compare/v0.16.1...v0.16.2) (2026-12-21)


### Features

* **agentplatform:** add, list and remove federated logins on agent environments ([65ab1dc](https://github.com/langchain-ai/langsmith-javascript/commit/65ab1dc860cf06dee305e99dc4751d8a694de929))
* **agentplatform:** recognise a federated caller as its agent at the gateways ([97ef6dd](https://github.com/langchain-ai/langsmith-javascript/commit/97ef6ddc5cd1489da7e1139c9b60dd31e59c8886))
* **annotation-queues:** delete queue items by run ID ([e73e1bb](https://github.com/langchain-ai/langsmith-javascript/commit/e73e1bbcd7ba0bc0e2645f1d7c8ac0b741f914de))
* **annotation-queues:** expose queue reviewers in the SDKs, CLI and MCP ([187efa9](https://github.com/langchain-ai/langsmith-javascript/commit/187efa96a2f401904ce9cc2f00e67c967ca0940b))
* **byoc:** let GCP data planes name a customer image registry at creation ([1301c50](https://github.com/langchain-ai/langsmith-javascript/commit/1301c509ecbf2ddaa5a710efcda6196ead9d1aab))
* **cli:** add projects update-v2 and deprecate projects update ([b137cca](https://github.com/langchain-ai/langsmith-javascript/commit/b137cca5cf005bd55e6b587eaa37294566b003cc))
* **cli:** expose audit logs in the SDKs, CLI and MCP catalog ([c831278](https://github.com/langchain-ai/langsmith-javascript/commit/c8312784ad42f90c8ba2b92069aef1b26af83bbb))
* **cli:** expose run rule create as evaluators create-rule ([32ba890](https://github.com/langchain-ai/langsmith-javascript/commit/32ba89029d621a06145779d1b66053a5194d91b1))
* **cli:** expose the runs users query in the SDKs, CLI and MCP catalog ([66d5d19](https://github.com/langchain-ai/langsmith-javascript/commit/66d5d19b2d0469565eaf45f8c778f59ee0a9c96e))
* **fleet:** show agents shared across workspaces ([9ff970a](https://github.com/langchain-ai/langsmith-javascript/commit/9ff970a7dd3710df93bc669a0c7a62e89645d344))
* **sandboxes:** run a startup command on every boot without memory ([8419334](https://github.com/langchain-ai/langsmith-javascript/commit/8419334298e124b4c6130f6dc5376486f3a4594b))
* **sandboxes:** stdin, kill and kill_on_disconnect on the exec SSE stream; client.sandboxes streams over SSE only ([6576555](https://github.com/langchain-ai/langsmith-javascript/commit/657655520818953267cbbc7adc8cd2b0b22d9a1d))
* **sandboxes:** support shared RWX mounts for CladeFS volumes ([4e402ef](https://github.com/langchain-ai/langsmith-javascript/commit/4e402ef5431704643aaa536af9017f64d09fdca8))
* **saved-views:** add a cursor-paginated v2 list of a project's saved views ([784449c](https://github.com/langchain-ai/langsmith-javascript/commit/784449c2dbde110bd89d2c6105846857e21973d4))
* **sdks:** move legacy annotation queue methods to the items endpoints ([6dd0677](https://github.com/langchain-ai/langsmith-javascript/commit/6dd0677f357c7070aa8d74233c13782386394f4e))


### Bug Fixes

* **fleet:** enforce ownership, inventory, and grant cleanup boundaries ([9818f17](https://github.com/langchain-ai/langsmith-javascript/commit/9818f1769e04bbd1f8b469ad2f3a163cfc2c3c63))
* **js:** keep a thread_id given to wrapClaudeAgentSDK ([f6e4771](https://github.com/langchain-ai/langsmith-javascript/commit/f6e477195fdc575aa1e1814ade375d8c43305bbc))
* **sdk:** exclude replica endpoints from trace metadata ([e06227c](https://github.com/langchain-ai/langsmith-javascript/commit/e06227c9a94549135ada4aecafd21b215598e3a1))


### Documentation

* use v2 filters in query API references ([5dcbacb](https://github.com/langchain-ai/langsmith-javascript/commit/5dcbacb80337d2c811c6054a7796a09f9ce862aa))


### Build System

* **deps-dev:** bump vite from 7.3.7 to 7.3.8 in /sdks/javascript ([895d7f6](https://github.com/langchain-ai/langsmith-javascript/commit/895d7f639df2d63b98fda2e4d9618577ddd342bc))
* **deps:** bump vite from 8.3.4 to 8.3.7 in /sdks/javascript/internal/environment_tests/test-exports-vite ([ed1d678](https://github.com/langchain-ai/langsmith-javascript/commit/ed1d678dfd0a0a48d75fe115c071406b872d380b))

## [0.16.1](https://github.com/langchain-ai/langsmith-javascript/compare/v0.16.0...v0.16.1) (2026-12-17)


### Bug Fixes

* **sdk:** keep Node module imports out of the JS browser bundle ([2f0748b](https://github.com/langchain-ai/langsmith-javascript/commit/2f0748b1891733e29909a65b2f8cda7027a9f4d6))

## [0.16.0](https://github.com/langchain-ai/langsmith-javascript/compare/v0.15.0...v0.16.0) (2026-12-17)


### ⚠ BREAKING CHANGES

* **sdk:** sandboxes on the main LangSmith client; deprecate SandboxClient

### Features

* chart thread evaluator feedback on coding agent overviews ([4022fdf](https://github.com/langchain-ai/langsmith-javascript/commit/4022fdf86e6d2c56de17101eb689cf2ffec96d4b))
* **sandboxes:** 7-day sandbox memory lifetime, enforced per workspace by flag, warn-only by default ([25b749c](https://github.com/langchain-ai/langsmith-javascript/commit/25b749c469c8835d121bead2b48dc50a930d9bf3))
* **sandboxes:** serve download links from a stored copy behind a 16-character token ([2743104](https://github.com/langchain-ai/langsmith-javascript/commit/2743104e08f47cf0e8d1566291de55f25ad791a6))
* **sdk:** sandboxes on the main LangSmith client; deprecate SandboxClient ([046fa71](https://github.com/langchain-ai/langsmith-javascript/commit/046fa712aefe9c2681536ed2af87058a737e27a4))
* show elapsed duration in the Threads table ([edf100b](https://github.com/langchain-ai/langsmith-javascript/commit/edf100bca7077ad7f940200c047e14552c809d6c))


### Documentation

* **sandboxes:** backtick placeholder URLs in API field descriptions ([687f986](https://github.com/langchain-ai/langsmith-javascript/commit/687f9860e9636b2bce37960218366b587ebe916e))

## [0.15.0](https://github.com/langchain-ai/langsmith-javascript/compare/v0.14.6...v0.15.0) (2026-12-16)


### ⚠ BREAKING CHANGES

* **annotation-queues:** items.list returns ItemsBidirectionalCursorGetPagination instead of ItemsCursorGetPagination in Python, TypeScript and Go
* **runs:** cursor-paginate GET /v2/traces/{trace_id}/runs [closes LSO-5055]

### Features

* **annotation-queues:** expose previous_cursor on items.list pages ([fb6b70d](https://github.com/langchain-ai/langsmith-javascript/commit/fb6b70d395f84d47c0fde841fdb7de53fcc12780))
* **annotation-queues:** items.list returns ItemsBidirectionalCursorGetPagination instead of ItemsCursorGetPagination in Python, TypeScript and Go ([fb6b70d](https://github.com/langchain-ai/langsmith-javascript/commit/fb6b70d395f84d47c0fde841fdb7de53fcc12780))
* **annotation-queues:** let backward item lists start from the end ([7610b42](https://github.com/langchain-ai/langsmith-javascript/commit/7610b421c62b16960b2c4b8c17d7f33becb0c1bd))
* **byoc:** accept a custom hostname for Azure data planes ([e7803bd](https://github.com/langchain-ai/langsmith-javascript/commit/e7803bd9752404a7337f232b4b9066566ca5fa10))
* **byoc:** serve GCP data planes at a customer hostname ([88fccbb](https://github.com/langchain-ai/langsmith-javascript/commit/88fccbb78611764916293c2736f0d501e1ccbe4e))
* **byoc:** set an AWS custom domain on data plane creation ([53be072](https://github.com/langchain-ai/langsmith-javascript/commit/53be0726f5d4464e47de0868108888eac3a4f0b6))
* **byoc:** show GCP custom domain DNS records in the API and UI ([edce852](https://github.com/langchain-ai/langsmith-javascript/commit/edce852b536fed02b7c696bc102e830515e25dc7))
* **charts:** record and show dashboard creators ([6d0aa3c](https://github.com/langchain-ai/langsmith-javascript/commit/6d0aa3c053041254a297d43b4f255ce57cf10cea))
* **cli:** expose organization model prices in the SDKs, CLI and MCP catalog ([f232063](https://github.com/langchain-ai/langsmith-javascript/commit/f232063129b252e81f2cafeef925d7956406df09))
* **cli:** expose project end users in the SDKs, CLI and MCP catalog ([654d3bd](https://github.com/langchain-ai/langsmith-javascript/commit/654d3bd389cc8e6e015f7956b24d692d56213cf5))
* **cli:** expose prompt repos and commits in the CLI and MCP catalog ([73a9e91](https://github.com/langchain-ai/langsmith-javascript/commit/73a9e91f65a6423a2fe4667ee88873992887adc7))
* **cli:** expose user groups in the SDKs, CLI and MCP catalog ([dff805a](https://github.com/langchain-ai/langsmith-javascript/commit/dff805ae750b3bde1e57b6202d5fe728d50279f3))
* **data-planes:** let BYOC customers set the sandbox host pool size on AWS ([6f86bda](https://github.com/langchain-ai/langsmith-javascript/commit/6f86bda03310e19f2eb35ba80e0b31812cdda03f))
* **evaluators:** create raven-1 trajectory model evaluators in one API call ([0f60995](https://github.com/langchain-ai/langsmith-javascript/commit/0f60995e3b0bb0cf274187bb9b419ece17bf031b))
* **fleet:** publish agent and thread operations and generate them in the SDKs ([5885d3f](https://github.com/langchain-ai/langsmith-javascript/commit/5885d3f8336fbc4a1fe8dc6133bcd55f07748102))
* record which rule added each annotation queue item ([b9d6a95](https://github.com/langchain-ai/langsmith-javascript/commit/b9d6a95813ee5c448e2833eff489f61d9721de4f))
* Report experiment webhook support and set SDK end_time ([31dad70](https://github.com/langchain-ai/langsmith-javascript/commit/31dad70428bcce9f605ed6c7557cbce854a2847b))
* **run-rules:** turn off rules whose saved filter SmithDB rejects [closes LSO-5316] ([82996d0](https://github.com/langchain-ai/langsmith-javascript/commit/82996d0e8497c77296f9fe71d4593aaf5c7f10be))
* **runs:** cursor-paginate GET /v2/traces/{trace_id}/runs [closes LSO-5055] ([34296da](https://github.com/langchain-ai/langsmith-javascript/commit/34296da493c45140b8e923db60f601895a0e6eca))
* **sandboxes:** configurable refresh interval for bucket mounts ([ad03a26](https://github.com/langchain-ai/langsmith-javascript/commit/ad03a26a8969bd434a06126b9a25a44580aa5b03))
* **sandboxes:** support regional endpoints for GCS mounts ([fc8b396](https://github.com/langchain-ai/langsmith-javascript/commit/fc8b3962a59cbeb3a53f7e268ec0a9b31224b1e4))
* **sessions:** add Go v2 project delete routes ([8ecae95](https://github.com/langchain-ai/langsmith-javascript/commit/8ecae9518f1c022148774d6b604004b982992589))
* **smithdb:** support PostgreSQL extended queries in the gateway ([8e2c2b9](https://github.com/langchain-ai/langsmith-javascript/commit/8e2c2b9f1c6d50e8490452595720541814b9a200))


### Bug Fixes

* **js-sdk:** send feedback configuration in createFeedback ([c6bc568](https://github.com/langchain-ai/langsmith-javascript/commit/c6bc5682f789bd7d8003c95f20e7ae291b2fc4e1))
* **js-sdk:** validate scores against explicit feedback configs ([5cea609](https://github.com/langchain-ai/langsmith-javascript/commit/5cea609605e9395a8aa6ff8f36152098b77e7444))


### Documentation

* **sql:** describe the SQL dialect for query_sql and sql query ([7db7c94](https://github.com/langchain-ai/langsmith-javascript/commit/7db7c94cd48bb0c061ec5cd4aded956b5c3dec54))


### Build System

* **deps-dev:** bump @types/jest from 29.5.11 to 30.0.0 in /sdks/javascript ([e043700](https://github.com/langchain-ai/langsmith-javascript/commit/e043700456662d4fa157691fff07c00af51e55b4))
* **deps-dev:** bump @types/node from 25.9.8 to 26.6.11 in /sdks/javascript ([8dee3b6](https://github.com/langchain-ai/langsmith-javascript/commit/8dee3b61db516b22fb26c0e366a6523065752e16))
* **deps-dev:** bump the minor-and-patch group across 1 directory with 18 updates ([60a3ad3](https://github.com/langchain-ai/langsmith-javascript/commit/60a3ad36bac215160c1297fc4dfce271a46812c9))
* **deps-dev:** bump TypeScript from 5.8.3 to 6.0.3 in /sdks/javascript ([26f0a0f](https://github.com/langchain-ai/langsmith-javascript/commit/26f0a0f5f68d994fd9337f8efd9ee09814eeb087))
* **deps-dev:** update JavaScript SDK minor and patch dependencies ([3d562f5](https://github.com/langchain-ai/langsmith-javascript/commit/3d562f5d38caef1dd6899ca07dec80236da736ea))

## [0.14.6](https://github.com/langchain-ai/langsmith-javascript/compare/v0.14.5...v0.14.6) (2026-12-08)


### Features

* add Azure OpenAI as a decision-model provider ([9adba89](https://github.com/langchain-ai/langsmith-javascript/commit/9adba89e0ca8008b7fe4d7532925218cd9aa24da))
* **deprecation:** move the v1 SaaS sunset to Feb 15, 2027 ([e97e485](https://github.com/langchain-ai/langsmith-javascript/commit/e97e485ed3746d3d11e309323ed3c7ee38fa609d))
* **sandboxes:** publish the sandbox architecture field ([acd11aa](https://github.com/langchain-ai/langsmith-javascript/commit/acd11aa37b62e3439a6d431103c0352ea6f7d289))


### Bug Fixes

* **annotation-queues:** restore legacy single-review completion for service accounts ([0db2734](https://github.com/langchain-ai/langsmith-javascript/commit/0db2734de4089fdb8557b500e7c3bf126bd0a7c7))


### Chores

* **deps-dev:** bump @anthropic-ai/sdk from 0.98.1 to 1.8.0 in /sdks/javascript ([bbba4df](https://github.com/langchain-ai/langsmith-javascript/commit/bbba4df981ee0f700ca0db6f0a4cab00f746ae35))
* **deps-dev:** bump @google/genai from 2.23.0 to 3.3.0 in /sdks/javascript ([507f810](https://github.com/langchain-ai/langsmith-javascript/commit/507f81035a48496f9701e02e2f80c38b376f7d8e))
* **deps-dev:** bump mongoose from 9.11.4 to 9.12.2 in /sdks/javascript ([eb0fc4b](https://github.com/langchain-ai/langsmith-javascript/commit/eb0fc4bc324e98a528ac7519656a00855c607c0f))
* **deps-dev:** bump vitest from 4.1.11 to 5.1.0 in /sdks/javascript ([ea77e55](https://github.com/langchain-ai/langsmith-javascript/commit/ea77e558bd31aa0ba6e716c20f3fa7a22fff5cee))


### Build System

* **deps-dev:** bump the minor-and-patch group across 1 directory with 31 updates ([2f126dd](https://github.com/langchain-ai/langsmith-javascript/commit/2f126ddb674269ad6157777d64c87a3be0525ca3))
* **sdk:** patch fast-xml-parser in the JavaScript SDK lockfile ([bbcac49](https://github.com/langchain-ai/langsmith-javascript/commit/bbcac493363b0a657c3fc99828c80e2392a1428c))
* **sdks:** bump minimatch from 11.0.9 to 11.0.10 in /sdks/javascript ([8b09e1e](https://github.com/langchain-ai/langsmith-javascript/commit/8b09e1e19beef08a7f0f6ad8b13f34b39c698889))
* **sdks:** patch tar in JavaScript SDK test tooling ([0e227fb](https://github.com/langchain-ai/langsmith-javascript/commit/0e227fb22761d89a8e67d0b2dcfbd4a0dfbf6f4f))
* **sdks:** remove affected glob versions from JavaScript tooling ([007518c](https://github.com/langchain-ai/langsmith-javascript/commit/007518c51bddab4570de612a4a91afae3d849705))

## [0.14.5](https://github.com/langchain-ai/langsmith-javascript/compare/v0.14.4...v0.14.5) (2026-12-04)


### Features

* **annotation-queues:** separate Disagreed from Completed in the review sidebar and queue Overview ([5d403fb](https://github.com/langchain-ai/langsmith-javascript/commit/5d403fbcca10a1b80fefec3d0f5f394534d04dc5))
* **sql:** stream SQL query results on request ([3ff28ab](https://github.com/langchain-ai/langsmith-javascript/commit/3ff28ab6273d76a9ecf14fe44bdffda131db46c8))


### Bug Fixes

* **sandbox:** verify proxy callbacks against LangSmith's sandbox callback keys, and refuse user tokens signed with them ([8da19de](https://github.com/langchain-ai/langsmith-javascript/commit/8da19decc4c58bf6e5fcdcf612bb9123b6a72730))


### Chores

* **deps-dev:** bump dotenv from 17.4.2 to 18.0.10 in /sdks/javascript ([9127a52](https://github.com/langchain-ai/langsmith-javascript/commit/9127a52b778fa05bb2cbdd7226d2528476cbed3b))

## [0.14.4](https://github.com/langchain-ai/langsmith-javascript/compare/v0.14.3...v0.14.4) (2026-12-03)


### Features

* **annotation-queues:** record finals as feedback on the item's run ([a97f497](https://github.com/langchain-ai/langsmith-javascript/commit/a97f497831a5c05ffbf74e1ad15da4f785843f08))
* **authz:** switch checks to the renamed permissions [resolves ENT-2053] ([c2d8fbb](https://github.com/langchain-ai/langsmith-javascript/commit/c2d8fbb49ed27d24439f12de77928750620c74b7))
* **mcp:** let agents set up online evaluation and automation rules ([7c4b65b](https://github.com/langchain-ai/langsmith-javascript/commit/7c4b65b03effb1fa664e7c5b975deb695cff86e6))
* **sdks:** accept caller-supplied sandbox command IDs ([ce11b19](https://github.com/langchain-ai/langsmith-javascript/commit/ce11b1961618c81775c5fc061cd27f0f2dc054e7))
* **sdks:** eagerly reconnect and close sandbox command handles ([1a0a431](https://github.com/langchain-ai/langsmith-javascript/commit/1a0a4318151bca5a84929f1b9ceea3c989e8c801))


### Bug Fixes

* **sdks:** keep sandbox command streams open after kill ([d0523f9](https://github.com/langchain-ai/langsmith-javascript/commit/d0523f926cd938c5f8ca0648a259fc3e02a78e22))


### Documentation

* document v2 query filter syntax ([9624456](https://github.com/langchain-ai/langsmith-javascript/commit/9624456fee89b790c5b347a234230c1cdd197eb6))


### Build System

* **sdks:** patch vulnerable JavaScript tooling dependencies ([f40e391](https://github.com/langchain-ai/langsmith-javascript/commit/f40e391d7c83c15a0d5adf3de8128d10125616e3))
* **sdks:** upgrade JavaScript SDK test dependencies to LangChain 1.x ([244fbed](https://github.com/langchain-ai/langsmith-javascript/commit/244fbed6c8f520a0a295ef41771640e42f957d91))

## [0.14.3](https://github.com/langchain-ai/langsmith-javascript/compare/v0.14.2...v0.14.3) (2026-12-02)


### Features

* **sandboxes:** publish command and network log OpenAPI contracts ([4c2444d](https://github.com/langchain-ai/langsmith-javascript/commit/4c2444dfbe9116f3b12de9e0721b0841f0279e6e))
* **sdk:** generate organization data planes ([3d38f5c](https://github.com/langchain-ai/langsmith-javascript/commit/3d38f5c9bf170b214186343ed0b476f0be5df50c))


### Build System

* **sdks:** patch vulnerable glob in JavaScript SDK tooling ([ff9996b](https://github.com/langchain-ai/langsmith-javascript/commit/ff9996b4c7085a6e767a3e5c701c8aa3d06c33b8))

## [0.14.2](https://github.com/langchain-ai/langsmith-javascript/compare/v0.14.1...v0.14.2) (2026-12-01)


### Features

* **annotation-queues:** add open and waiting_on_others item lists ([4cfa50e](https://github.com/langchain-ai/langsmith-javascript/commit/4cfa50e7d3e518b46581047cfd597e9f3efe309c))
* Context Hub stores binary and large files, and Git mirrors ([f431163](https://github.com/langchain-ai/langsmith-javascript/commit/f431163677e3eca7cd98fd13966600ee30f84d5b))
* **evaluators:** add a trajectory evaluator type for raven-1 ([e4a6cfe](https://github.com/langchain-ai/langsmith-javascript/commit/e4a6cfe88172e8477b7a48e20a8d90823191d9e3))
* **js:** trace MCP clients and servers ([27bb781](https://github.com/langchain-ai/langsmith-javascript/commit/27bb7814ccba111b96ee8a2a4e216c25e4500485))


### Bug Fixes

* gate sandbox nested virtualization behind an entitlement ([05893fa](https://github.com/langchain-ai/langsmith-javascript/commit/05893faeeddfe9ab4eb923a8de09ac7cedba3e7d))

## [0.14.1](https://github.com/langchain-ai/langsmith-javascript/compare/v0.14.0...v0.14.1) (2026-11-29)


### Features

* accept cancelled run status in readers ([f7e74a9](https://github.com/langchain-ai/langsmith-javascript/commit/f7e74a927f1a0d0bb80ddc3c3e2a6f0ac673eb94))
* **annotation-queues:** list a queue's reviewers with their progress ([b69efc8](https://github.com/langchain-ai/langsmith-javascript/commit/b69efc88efbc70e6cbdd2d4cc1f14429c514f1bc))
* **runs:** expose inserted_at on V2 run and comparison reads ([828e501](https://github.com/langchain-ai/langsmith-javascript/commit/828e5011b62c47ac979ed42d814e6f9dd7bc6280))
* **sdks:** emit ls_run_status on OTEL spans and test Claude Agent SDK cancel paths (LIN-734) ([11ccbe7](https://github.com/langchain-ai/langsmith-javascript/commit/11ccbe70b128d6476acf7f701a6b29eabb51e7b1))


### Bug Fixes

* **sdk:** log Gemini model turns with the assistant role in wrapper inputs ([d87590b](https://github.com/langchain-ai/langsmith-javascript/commit/d87590b78b21e613ed38b5ac15b5ea40fcfa842d))
* **sdks:** patch vulnerable Java, JavaScript and Python SDK dependencies ([da16271](https://github.com/langchain-ai/langsmith-javascript/commit/da1627152fd9037257f82858de07b7846bd361cf))


### Build System

* **deps:** patch fast-uri in JavaScript webpack export test ([13e1574](https://github.com/langchain-ai/langsmith-javascript/commit/13e1574fe2567b908c05c99d7278c63692cf7289))

## [0.14.0](https://github.com/langchain-ai/langsmith-javascript/compare/v0.13.1...v0.14.0) (2026-11-23)


### ⚠ BREAKING CHANGES

* add cursor-paginated workspace secrets listing

### Features

* add cursor-paginated workspace secrets listing ([494974e](https://github.com/langchain-ai/langsmith-javascript/commit/494974e215c231adf78fa0c040c469e492f679fa))
* **cli:** expose sandbox memory, lifecycle, snapshot, volume and file options ([8efce61](https://github.com/langchain-ai/langsmith-javascript/commit/8efce6127a09c0f956a3fa815554de9ec618b1c1))
* **feedback:** delete feedback from Go ([6ef5a91](https://github.com/langchain-ai/langsmith-javascript/commit/6ef5a915f7a1a0493aa3896bc9901ea7c06b7977))
* **sdks:** post thread feedback from the Python and JS clients ([02657c0](https://github.com/langchain-ai/langsmith-javascript/commit/02657c01d5ea9226862b3bed506a3e1801564118))


### Bug Fixes

* **js:** attach LangChain runs to the RunTree passed to getLangchainCallbacks ([19bc16e](https://github.com/langchain-ai/langsmith-javascript/commit/19bc16ee66b0ef04a7c044fe877662ab8645cc25))
* **robin:** keep Terminal-Bench verifiers running through a dropped connection ([42bdd02](https://github.com/langchain-ai/langsmith-javascript/commit/42bdd0217959d0a49a8bd0d8c45a411fa6b79caa))
* **run-rules:** return backfill_id on create and list every outcomes page in backfill logs ([984efa4](https://github.com/langchain-ai/langsmith-javascript/commit/984efa4221d57dfa993942970335263ab5fa4615))


### Build System

* **deps:** patch undici for CVE-2026-120415 ([a348652](https://github.com/langchain-ai/langsmith-javascript/commit/a348652c600cc371a586ed9f2e28bbc159fa30a8))

## [0.13.1](https://github.com/langchain-ai/langsmith-javascript/compare/v0.13.0...v0.13.1) (2026-11-20)


### Features

* **annotation-queues:** return agreement on the items list and count ([4d91b29](https://github.com/langchain-ai/langsmith-javascript/commit/4d91b292884630303965f663ab7100a93e5ada2f))
* **annotation-queues:** set and clear a final answer on a completed item ([e7db651](https://github.com/langchain-ai/langsmith-javascript/commit/e7db6510de1a9de13f99386054ae1f7f07310401))
* **host:** chart Postgres out-of-memory restarts for Cloud SQL deployments ([f63ce89](https://github.com/langchain-ai/langsmith-javascript/commit/f63ce8900996e670c7971646971a1edb8c998e1f))
* let LangSmith MCP agents report product feedback ([1073d94](https://github.com/langchain-ai/langsmith-javascript/commit/1073d9436c93d877bde880b5d7d3727d85d7be56))
* **python:** let evaluate() upload only some runs ([d7390c5](https://github.com/langchain-ai/langsmith-javascript/commit/d7390c579c2b303a00d8e0b3bbcf81aa684ca391))
* **runs:** add stride to /v2/threads/stats and return thread feedback stats ([4d35aaf](https://github.com/langchain-ai/langsmith-javascript/commit/4d35aafd871057d2fc3a86486040efed22668860))
* **sdk:** add sandbox volumes, batch delete and usage to the SDKs ([f32852e](https://github.com/langchain-ai/langsmith-javascript/commit/f32852e62e2077ecdcd26bae65c63a6703576ef7))
* **sdk:** add tag_value_ids to sandbox create in the Python and JS clients ([00bffa1](https://github.com/langchain-ai/langsmith-javascript/commit/00bffa1cef2511df7f0c5b18a55541e0774de712))
* **sdk:** generate workspace resource tag keys and values ([769f3b7](https://github.com/langchain-ai/langsmith-javascript/commit/769f3b7a52336bf0ae76f7fa66c2de362eb491ba))


### Bug Fixes

* **js:** keep toJSON() when a run is serialized on the worker thread ([83d6647](https://github.com/langchain-ai/langsmith-javascript/commit/83d664761090d480a038ba544c0a8be2cdd91b23))
* **run-rules:** apply all filters together in GET /runs/rules ([3dd4113](https://github.com/langchain-ai/langsmith-javascript/commit/3dd4113f9d9365b1b4f5b0d822dc65048096708d))
* **runs:** gate standard runs/query page limits behind FF_RUNS_QUERY_PAGE_LIMITS [closes LSO-5052] ([8a3c7d8](https://github.com/langchain-ai/langsmith-javascript/commit/8a3c7d86abbf38384ce0d94b0b52ce85b79bbed7))


### Documentation

* **runs:** mark POST /v2/traces/query as a read [closes LSO-5053] ([4900195](https://github.com/langchain-ai/langsmith-javascript/commit/490019586937c37c4863d791767fe839149449b0))

## [0.13.0](https://github.com/langchain-ai/langsmith-javascript/compare/v0.12.0...v0.13.0) (2026-11-17)


### ⚠ BREAKING CHANGES

* **sessions:** publish v2 write APIs and SDK methods
* **sandboxes:** require explicit permissions for sandbox access delegation
* **sandboxes:** add literal and callback proxy attribution

### Features

* **annotation-queues:** return rubric keys from the queue list behind include_rubric_keys ([8fd9272](https://github.com/langchain-ai/langsmith-javascript/commit/8fd92726f87a22080a9097ff34441c8a17cd3ca1))
* **byoc:** make sandboxes opt-in on AWS data planes and default host headroom to 0 ([d49335e](https://github.com/langchain-ai/langsmith-javascript/commit/d49335e5c5d0e15e1a9d5b3584fc6068c595ad74))
* **cli,sdk-go:** store profile secrets in the OS keychain ([cd3f59b](https://github.com/langchain-ai/langsmith-javascript/commit/cd3f59b5b74e3c66ca5e0fd4e15bb1340da6734b))
* **cli:** expose feedback list and create ([3fa8b68](https://github.com/langchain-ai/langsmith-javascript/commit/3fa8b68135ba8085d8afa3d3dd7f722c547fcec9))
* expose AI search parse in the public API and SDKs ([b9e3216](https://github.com/langchain-ai/langsmith-javascript/commit/b9e3216342b8a5bfe29cbdbdb91fae2d18a30ac7))
* parse AI search in query endpoints ([944aecd](https://github.com/langchain-ai/langsmith-javascript/commit/944aecd2e9a96cd551ad69d7aff5cb88a89a1ec2))
* per-priority queue charts on the deployment metrics page ([61f3669](https://github.com/langchain-ai/langsmith-javascript/commit/61f36693c749ebbd3a7a5e8fa820d56a72617dd4))
* **rules:** deprecate GET /api/v1/runs/rules and index run_rules for V2 paging ([5d410fc](https://github.com/langchain-ai/langsmith-javascript/commit/5d410fcd183206ea55070aacbbc1b9eaf743af35))
* **run-rules:** accept v2 filters for thread evaluators ([13026bd](https://github.com/langchain-ai/langsmith-javascript/commit/13026bd7a127514c5785e5472b2da19972fefb6c))
* **sandboxes:** add literal and callback proxy attribution ([905a66a](https://github.com/langchain-ai/langsmith-javascript/commit/905a66ab83ace13cabb754be788b7e3e6ccb6ec4))
* **sandboxes:** require explicit permissions for sandbox access delegation ([2028be4](https://github.com/langchain-ai/langsmith-javascript/commit/2028be48fab131c6849a99dad92e1eeb3f351aff))
* **sandboxes:** restrict header rules to an exact scheme and port ([1541706](https://github.com/langchain-ai/langsmith-javascript/commit/15417062c81c972235e1250f9743bd4cf82ff4ba))
* scope roster queue review to dealt assignments ([afb4e4c](https://github.com/langchain-ai/langsmith-javascript/commit/afb4e4c3adcb161b502a7bb4203981ea0a65b82e))
* **sdk:** generate Prompt Hub repos and commits in the Python and TypeScript SDKs ([441ed34](https://github.com/langchain-ai/langsmith-javascript/commit/441ed34c0b7df1e8daa6ab366e07f037be6976b7))
* **sdk:** generate workspace secrets list ([b096844](https://github.com/langchain-ai/langsmith-javascript/commit/b09684494ad9551301ce5d09ff5e45d830ddc8a0))
* **sdks:** add paginated V2 rule-list methods ([7cbbeab](https://github.com/langchain-ai/langsmith-javascript/commit/7cbbeabd42ee115697872a0c2697da4b0763c289))
* **sdks:** move internal methods off deprecated endpoints ([828c083](https://github.com/langchain-ai/langsmith-javascript/commit/828c083c05f7e95c47dd9a079c53417ca0c80295))
* **sessions:** publish v2 write APIs and SDK methods ([e10f338](https://github.com/langchain-ai/langsmith-javascript/commit/e10f338fa3266edcc6e4c2670e9eaa4db4b87636))
* show total agent count in the table header ([cd8243f](https://github.com/langchain-ai/langsmith-javascript/commit/cd8243fddd48d4af24a1cad7bb6b9b2f8cb1ceeb))


### Bug Fixes

* **sandboxes:** never attach proxy credentials to non-canonical paths ([a1e2fb7](https://github.com/langchain-ai/langsmith-javascript/commit/a1e2fb71d7323f9538abaf8ec203a4d0669f5fdd))
* **sdk-js:** wrapAISDK and LangSmithTelemetry should handle abort signal gracefully ([0a1b2d6](https://github.com/langchain-ai/langsmith-javascript/commit/0a1b2d6fd7e4736c011ba42187681cfff2292d1f))
* **sdk:** populate Vercel AI first-token timing ([a7002bd](https://github.com/langchain-ai/langsmith-javascript/commit/a7002bd815bb5adf28be708c897a1dcc3f78bce8))
* **sessions:** align v1 endpoint sunset notices to July 1, 2027 ([272b85d](https://github.com/langchain-ai/langsmith-javascript/commit/272b85dee8be2623f20f5362540361c2af42fba3))


### Chores

* **deps-dev:** bump mongoose from 9.10.1 to 9.11.4 in /sdks/javascript ([2cc73ba](https://github.com/langchain-ai/langsmith-javascript/commit/2cc73ba96a7034d08e5df217ab80d0cda1a09978))
* **deps-dev:** bump openai from 6.49.0 to 7.54.0 in /sdks/javascript ([8a0e193](https://github.com/langchain-ai/langsmith-javascript/commit/8a0e193d8811048cce8d457a3b5a63e28140dc1d))


### Documentation

* clarify public trace query read semantics ([ed81b51](https://github.com/langchain-ai/langsmith-javascript/commit/ed81b516c90e20b511d9b2e5244255ac5736cbb0))


### Build System

* **deps-dev:** bump the minor-and-patch group across 1 directory with 32 updates ([a71dacc](https://github.com/langchain-ai/langsmith-javascript/commit/a71dacc3d1d2ff228c1930a26c13cdbd07516758))

## [0.12.0](https://github.com/langchain-ai/langsmith-javascript/compare/v0.11.8...v0.12.0) (2026-11-10)


### ⚠ BREAKING CHANGES

* **sessions:** filter GET /api/v2/sessions by session type
* **api:** hide the Missing sentinel from annotation queue and chart PATCH schemas
* **sdk:** feedback rubric parity in the Python and JS clients
* **sessions:** document project costs as numbers

### Features

* add evaluator metadata field ([1e69df1](https://github.com/langchain-ai/langsmith-javascript/commit/1e69df15aca931fe44663a8e2c97933138f8a089))
* **agent-platform:** expose the agent's UUID on agent responses ([c9337eb](https://github.com/langchain-ai/langsmith-javascript/commit/c9337eb0ff3c2630fdaeab389dcb3d7a62fb423f))
* **engine:** add issue type (actionable | finding) ([6a221b2](https://github.com/langchain-ai/langsmith-javascript/commit/6a221b2fa6ce62c1c55edf13c41cab2b7fc67655))
* filter evaluators by metadata ([8997a89](https://github.com/langchain-ai/langsmith-javascript/commit/8997a89bddd6afa25926d06d8ac2277f2807fb93))
* generate SQL query SDK clients ([3b6c54a](https://github.com/langchain-ai/langsmith-javascript/commit/3b6c54aa2affd14d152630f771a39d1056a24915))
* **js:** compress queued runs with zstd when the server allows it ([219c82c](https://github.com/langchain-ai/langsmith-javascript/commit/219c82cab045976f2854ad6a918e640d98a89c4a))
* **run-rules:** thread-level decision-model rules ([ec5ef92](https://github.com/langchain-ai/langsmith-javascript/commit/ec5ef929779454121efcef4c1c7d05e01c2e1cc0))
* **sdk:** add bulk example metadata update to the SDKs ([ed99c7d](https://github.com/langchain-ai/langsmith-javascript/commit/ed99c7de8be5f75cb52d269de0934465f343c011))
* **sdk:** add datasets.listV2 for GET /api/v2/datasets ([f1ccca3](https://github.com/langchain-ai/langsmith-javascript/commit/f1ccca3b81b46c1372359e6dad4e966525870d38))
* **sdk:** feedback rubric parity in the Python and JS clients ([fe2aaa1](https://github.com/langchain-ai/langsmith-javascript/commit/fe2aaa19418cd6f3b21af76408d075dfc4fd29a9))
* search agents by normalized name or ID ([6e20753](https://github.com/langchain-ai/langsmith-javascript/commit/6e207539b401da2feb4fcf132cec53d6538c71ce))
* **sessions:** accept longlived_ttl_days on POST and PATCH /sessions ([6d11159](https://github.com/langchain-ai/langsmith-javascript/commit/6d11159cf8a67a49cb2710cb63a0af26e1c9f7e9))
* **sessions:** add cursor-paginated GET /api/v2/sessions ([ab249d0](https://github.com/langchain-ai/langsmith-javascript/commit/ab249d000f346f0fb4cfabecc8fe481f8e1f4777))
* **sessions:** filter GET /api/v2/sessions by session type ([4fdb01f](https://github.com/langchain-ai/langsmith-javascript/commit/4fdb01fa8684ac17432639cb7a0996ec2f8de756))
* **ttl:** make the allowed long-lived retention days configurable ([3c22ee5](https://github.com/langchain-ai/langsmith-javascript/commit/3c22ee5d7ef37ca6975ad289172c04635e8868cc))


### Bug Fixes

* **api:** hide the Missing sentinel from annotation queue and chart PATCH schemas ([6655cf0](https://github.com/langchain-ai/langsmith-javascript/commit/6655cf0481f161f077d48a725e29c6a61cf67121))
* enable changing Studio no-code agent owners ([e169f8e](https://github.com/langchain-ai/langsmith-javascript/commit/e169f8e44f1d868f39c86cca9aa2e1bc019b7412))
* **sdk:** update dataset splits via the bulk metadata endpoint ([43aca05](https://github.com/langchain-ai/langsmith-javascript/commit/43aca056b581c64fcdba5f1b73364bbd32328b2d))
* **sessions:** document project costs as numbers ([c888239](https://github.com/langchain-ai/langsmith-javascript/commit/c888239c8e790b2a48727def5b11533b1cf7280f))
* **sessions:** generate sessions.delete for the Python and TypeScript SDKs ([9304dd0](https://github.com/langchain-ai/langsmith-javascript/commit/9304dd01c262099b602019358f60225cadb04924))
* **sessions:** generate sessions.retrieve for the Python and TypeScript SDKs ([e6a5de3](https://github.com/langchain-ai/langsmith-javascript/commit/e6a5de388fefe993086abaec0b1504806562c3f0))


### Chores

* **js:** bump systeminformation, undici and zod for security fixes ([290ec6f](https://github.com/langchain-ai/langsmith-javascript/commit/290ec6f5c9b80c0115db6466b48721013978f7c5))


### Documentation

* **annotation-queues:** document extend_trace_retention default on add items ([a622c88](https://github.com/langchain-ai/langsmith-javascript/commit/a622c880a970a58fa53dd4ba3f4f400e9ab9c9e3))


### Styles

* **sdk:** format harness-agent integration test ([e83213b](https://github.com/langchain-ai/langsmith-javascript/commit/e83213b43d5d476a336b4316ae088baf77b625bf))


### Build System

* **deps:** bump vulnerable JS and Python dependencies ([8176ec8](https://github.com/langchain-ai/langsmith-javascript/commit/8176ec8268094501c1cd3b02ca900b9b076d91d1))

## [0.11.8](https://github.com/langchain-ai/langsmith-javascript/compare/v0.11.7...v0.11.8) (2026-11-03)


### Features

* **sandboxes:** narrow AWS/GCP proxy rules with match_hosts, pass through presigned URLs ([31e581c](https://github.com/langchain-ai/langsmith-javascript/commit/31e581cf1019caba98e8f49115a147a5fb51a673))


### Bug Fixes

* expose session dashboards in Python and TypeScript SDKs ([b15dd3f](https://github.com/langchain-ai/langsmith-javascript/commit/b15dd3f36f722a372ee2afa183ed0b27621202de))


### Performance Improvements

* **js:** write each run to the gzip stream in one write ([cc9419a](https://github.com/langchain-ai/langsmith-javascript/commit/cc9419a7aee379780a18f472558489e6bb733c74))


### Chores

* **sdk:** accept preserve_memory_on_stop in sandbox create_sandbox ([174c72e](https://github.com/langchain-ai/langsmith-javascript/commit/174c72e182b0b484feafab3dfee99f5a17a880fb))

## [0.11.7](https://github.com/langchain-ai/langsmith-javascript/compare/v0.11.6...v0.11.7) (2026-11-02)


### Features

* **sdk:** expose sandbox persistence in TypeScript client ([ba317e6](https://github.com/langchain-ai/langsmith-javascript/commit/ba317e6036ac187277de04c8fca5768a69bf63ce))

## [0.11.6](https://github.com/langchain-ai/langsmith-javascript/compare/v0.11.5...v0.11.6) (2026-10-31)


### Features

* **cli:** add langsmith evaluators create-decision-model ([4eef887](https://github.com/langchain-ai/langsmith-javascript/commit/4eef8870d09b966c86b3f3294d0bdbc289ed8395))
* **sandboxes:** AWS session tags on proxy role rules ([94937b7](https://github.com/langchain-ai/langsmith-javascript/commit/94937b7b35d8fc9e853aa25231d29d943f9c8681))
* **sdk:** read profile api_key_env in Python, JS and Java SDKs ([deb4271](https://github.com/langchain-ai/langsmith-javascript/commit/deb4271b33aea365032d94ba2359399cc396ec13))


### Bug Fixes

* **evaluators:** show the effective spend limit in the evaluator tables ([8022edf](https://github.com/langchain-ai/langsmith-javascript/commit/8022edf33b5b60bf6d79cf930ad0ea37583e7ba0))
* expose v1 session creation and updates in Python and TypeScript SDKs (LSO-4121, LSO-4130) ([2625568](https://github.com/langchain-ai/langsmith-javascript/commit/2625568bf6a282be7d3951b6bc965123f7e551ac))
* **sdks:** accept 204 No Content from delete endpoints ([5330121](https://github.com/langchain-ai/langsmith-javascript/commit/53301210ff9ddf07f1bae366c94bb3e8d59d5520))
* **sdks:** unify shared-profile OAuth refresh locking ([c2aa959](https://github.com/langchain-ai/langsmith-javascript/commit/c2aa95914640783e4a111dedf97a2c030a43b133))


### Documentation

* **sandboxes:** document match_paths on proxy rules ([4b0f537](https://github.com/langchain-ai/langsmith-javascript/commit/4b0f537c2a539678399e47bc07cbe52953e7c7cc))

## [0.11.5](https://github.com/langchain-ai/langsmith-javascript/compare/v0.11.4...v0.11.5) (2026-10-29)


### Features

* add HTTPS destination rewrite rules for sandboxes ([34be0ec](https://github.com/langchain-ai/langsmith-javascript/commit/34be0ec87c27ec39083c4657108f9496ef688990))
* **annotation-queues:** rubric item required_if and visible_if conditions ([3287bde](https://github.com/langchain-ai/langsmith-javascript/commit/3287bded26da04a831a881b79ba038f6501bd1e8))
* **feedback:** add allows_multiple_categories flag to categorical feedback configs ([160e930](https://github.com/langchain-ai/langsmith-javascript/commit/160e930ed48cd742f62f69494d60907c66b91447))
* **sandboxes:** allow non-persistent mode for all tenants ([3f2bebf](https://github.com/langchain-ai/langsmith-javascript/commit/3f2bebf485b7bb9887dba6d3ac3a4ba73f50875c))
* **sandboxes:** show granular usage instead of dollar estimates ([8764ed8](https://github.com/langchain-ai/langsmith-javascript/commit/8764ed8f7ec85f0dfa4fa88a65e3c5e9eaaa7787))
* **sdks:** add create_decision_model to the generated SDKs ([48f6580](https://github.com/langchain-ai/langsmith-javascript/commit/48f6580500ce1ea76dabc3c3f5c68acc478a7686))


### Bug Fixes

* **js:** gzip queued runs as they arrive, like Python's zstd buffer ([ba8b710](https://github.com/langchain-ai/langsmith-javascript/commit/ba8b710b5aa16815213b0f6b0b8f661a94881fce))
* **sandboxes:** cap non-persistent sandbox disk at 16 GiB per vCPU ([a966b40](https://github.com/langchain-ai/langsmith-javascript/commit/a966b40de8bb581f4f38606382d97d40408b4f01))
* **sandboxes:** retain recorded storage across sampling gaps ([d1c55cb](https://github.com/langchain-ai/langsmith-javascript/commit/d1c55cb0f0693bc8b80551bdbc29258e2bdd5cb4))
* **sdk:** drop the base workspace for write replicas on another instance ([9493e5a](https://github.com/langchain-ai/langsmith-javascript/commit/9493e5aa4cadd1d2ce9ac59bfc4cb7f0d317422e))

## [0.11.4](https://github.com/langchain-ai/langsmith-javascript/compare/v0.11.3...v0.11.4) (2026-10-28)


### Features

* **sdk-js:** Let the Client Pick a CLI Login Profile and Prefer It Over the Shell Key ([e1356b2](https://github.com/langchain-ai/langsmith-javascript/commit/e1356b20e1c138325eda7049052e9f9e9237949a))


### Documentation

* **api:** describe the annotation queue, example and feedback token CLI flags ([4be339e](https://github.com/langchain-ai/langsmith-javascript/commit/4be339ec998207144e04b201c679e15ca65cd393))

## [0.11.3](https://github.com/langchain-ai/langsmith-javascript/compare/v0.11.2...v0.11.3) (2026-10-27)


### Features

* include subtree usage in frontend runs queries ([784adcb](https://github.com/langchain-ai/langsmith-javascript/commit/784adcb0e45f3061aeabcdc300570a460c7dcd15))
* **js:** accept address in OpenAI Agents and Vercel integrations ([db26521](https://github.com/langchain-ai/langsmith-javascript/commit/db26521cd8bad84798588fe4bd61d4c0df31554d))
* **sdks:** stream v2 run, trace and thread queries ([f66eff3](https://github.com/langchain-ai/langsmith-javascript/commit/f66eff33ba0e2adebcde94bb88cb9b96a957a8fe))


### Bug Fixes

* align v1 session write responses (LSO-4121, LSO-4130) ([77e765d](https://github.com/langchain-ai/langsmith-javascript/commit/77e765d13656028a3291954357cdb78fbb6bbd5c))

## [0.11.2](https://github.com/langchain-ai/langsmith-javascript/compare/v0.11.1...v0.11.2) (2026-10-27)


### ⚠ BREAKING CHANGES

* **sandboxes:** add sandbox volumes

### Features

* **backend:** add support for uploading custom avatars for agents ([c9c10f2](https://github.com/langchain-ai/langsmith-javascript/commit/c9c10f22838851b7947d97205d34a0e9f4a34c05))
* **engine:** scope GitHub fixes to the instance they were opened on ([82781ea](https://github.com/langchain-ai/langsmith-javascript/commit/82781ea8f60ad7044db4622a1770c8319f09f808))
* **sandboxes:** add sandbox volumes ([ded5cc0](https://github.com/langchain-ai/langsmith-javascript/commit/ded5cc0f356e9387903919069db6a8fa15709f70))
* **sandboxes:** create non-persistent sandboxes with `persistent: false` (private beta), never billed for storage ([3dbbe4e](https://github.com/langchain-ai/langsmith-javascript/commit/3dbbe4ebd0181cc61c1a902ea613a7f1307d0956))
* **sandboxes:** embed token-mode service URLs and browser windows with the token kept out of server-visible URLs ([be0a0ea](https://github.com/langchain-ai/langsmith-javascript/commit/be0a0ea2076e4b1780f62bf73b5c5acb12d33744))
* **sandboxes:** relay sandbox egress through a customer's network ([5246a91](https://github.com/langchain-ai/langsmith-javascript/commit/5246a91cb4e5c7a4f18fc2102e6e0f1b71b91a82))
* **sandboxes:** sandbox functions ([d5632f1](https://github.com/langchain-ai/langsmith-javascript/commit/d5632f1e07e0129bedfcbde9126ddcf2e465da65))
* support selective JavaScript evaluation uploads ([ebca8e1](https://github.com/langchain-ai/langsmith-javascript/commit/ebca8e1cd79af9f075f65e644e842f926da0bbce))


### Bug Fixes

* **sdk:** omit TypeScript sources and maps from JS package ([32915e8](https://github.com/langchain-ai/langsmith-javascript/commit/32915e8c7a4f63e092be247e7b03ff77ea66d0af))
* **sdk:** ship vendored license files in JS package ([3bc9ab7](https://github.com/langchain-ai/langsmith-javascript/commit/3bc9ab7ebbd4ccb59e43a04f1cc4f72018b9666f))


### Chores

* release 0.11.2 ([67f2aaf](https://github.com/langchain-ai/langsmith-javascript/commit/67f2aaff81a7a302aa0f9fb63b496c517e11a012))


### Documentation

* remove the beta label from agent addressing ([dd1d708](https://github.com/langchain-ai/langsmith-javascript/commit/dd1d708bb127a59e31ce0fadb0f6f94b64940fe6))
* **threads:** bring POST /api/v2/threads/query into API standards compliance ([4d31ffe](https://github.com/langchain-ai/langsmith-javascript/commit/4d31ffeeaea94b5e2d6f48cd61d017436c1c4b69))


### Refactors

* consolidate SDK tooling under sdks ([3150bc0](https://github.com/langchain-ai/langsmith-javascript/commit/3150bc08f3c47c9f7ca4627c74f065d1d470284d))

## [0.11.1](https://github.com/langchain-ai/langsmith-javascript/compare/v0.11.0...v0.11.1) (2026-10-23)


### Features

* add agent owner API support ([114ccc9](https://github.com/langchain-ai/langsmith-javascript/commit/114ccc9a71df437bffe57be7d946bc8f54715b0b))
* **agents:** add agent registry CRUD to SDKs and CLI ([6dcf245](https://github.com/langchain-ai/langsmith-javascript/commit/6dcf245b865ffe1e9aed5c92f71309df11b56b47))
* **cli:** expose runs share and get-url to the CLI ([a49befa](https://github.com/langchain-ai/langsmith-javascript/commit/a49befae0d11bb6a686c4167b51156c7efbee8b2))
* **code-eval-v2:** allow trajectory on code_evaluator_input storage ([373193d](https://github.com/langchain-ai/langsmith-javascript/commit/373193d1c9848574495a85dbc17b2244e45d2411))
* **engine:** scan and fix GitLab projects through a workspace service account ([2f19a24](https://github.com/langchain-ai/langsmith-javascript/commit/2f19a24a72c6e07d5d2f2a64a0a09fe497b27c27))
* **evaluators:** add a decision evaluator type ([98795f0](https://github.com/langchain-ai/langsmith-javascript/commit/98795f0b354fd20a2e3e0f25057a2756530ad1b4))
* **evaluators:** workspace_secrets_keys on code evaluator CRUD ([2f6c792](https://github.com/langchain-ai/langsmith-javascript/commit/2f6c792f4ab5a5758b1c2a6f37250ac6fd68f85b))
* **js-sdk:** batch createFeedback through the multipart endpoint ([7ec472a](https://github.com/langchain-ai/langsmith-javascript/commit/7ec472a216b2d1070a408624c60ea9b750e20427))
* **runs:** add feedback modified_at window to /v2/traces/query ([a214626](https://github.com/langchain-ai/langsmith-javascript/commit/a214626d2b2ee571e692e2dded4ae4c670d149a9))
* **sandboxes:** carry sandbox settings into snapshots with include ([20de753](https://github.com/langchain-ai/langsmith-javascript/commit/20de7538a19cd48143e5b1f44d19b75ccb2beac4))
* **sandboxes:** let LangSmith login service URLs be embedded by named origins ([b32d596](https://github.com/langchain-ai/langsmith-javascript/commit/b32d5963b1e5aa81706ed58658fe23d4a9fc748c))
* **sdk-js:** create and list enforced feedback configs ([990cd41](https://github.com/langchain-ai/langsmith-javascript/commit/990cd41502fff5f72b62d513c7ab0894cbf6011a))
* **sdk:** add select and excludeDefaultFields to listExamples in the JS SDK ([6e06ed6](https://github.com/langchain-ai/langsmith-javascript/commit/6e06ed671c3a04cae749edb1457ee4027505a130))
* **sdk:** expose prompt webhooks in the SDKs and the langsmith CLI ([d170f31](https://github.com/langchain-ai/langsmith-javascript/commit/d170f31bdc6abd6493b95a4d1e751d09f1e2256f))
* **sdk:** expose prompt webhooks in the SDKs and the langsmith CLI ([ae865f6](https://github.com/langchain-ai/langsmith-javascript/commit/ae865f6ba211b149985dded367ae113f67e53e94))


### Bug Fixes

* **deps:** remediate open Dependabot advisories ([73c7167](https://github.com/langchain-ai/langsmith-javascript/commit/73c71677b14874b4188142dc8b04decc9172c85d))
* **sandboxes:** add cursor pagination to registry listing ([a0042b6](https://github.com/langchain-ai/langsmith-javascript/commit/a0042b6be05ae09ddbfef5c57bd8deaf7d9c26fb))
* **sdk:** default JavaScript agent creation to EXTERNAL ([3e652c9](https://github.com/langchain-ai/langsmith-javascript/commit/3e652c986b86922caf3a8f2f80234a4febeba072))
* **sdk:** keep wrap_openai Responses stream output when it ends incomplete or failed ([7faf71c](https://github.com/langchain-ai/langsmith-javascript/commit/7faf71ce6f719186529474c6a54f395420f21f81))
* support Standard Units in sandbox cost breakdowns ([3a7b3b4](https://github.com/langchain-ai/langsmith-javascript/commit/3a7b3b4b9ba8347b99af69812374e07ca2f7a428))
* update reference outputs ([bb02776](https://github.com/langchain-ai/langsmith-javascript/commit/bb0277648117ff5397625c6385c9473abd0d4846))


### Chores

* remove langsmith-sdk and staging repo leftovers, update SDK docs ([422242b](https://github.com/langchain-ai/langsmith-javascript/commit/422242bb9691aaa620af4447597b9145cf4bf387))
* **sdks:** stop committing generated .stats.yml ([950fbd9](https://github.com/langchain-ai/langsmith-javascript/commit/950fbd91624f5b0bfdb4e0bb33ec635399092d5a))


### Documentation

* point SDK agents at the monorepo JavaScript source ([9028f69](https://github.com/langchain-ai/langsmith-javascript/commit/9028f692768b466527e80f53ac55dbc7b26f8d47))


### Build System

* bump JavaScript SDK dependencies for security fixes ([75a71a7](https://github.com/langchain-ai/langsmith-javascript/commit/75a71a78d527430bd36e297dbfe630c6e22a610d))
* **sdks:** share sandbox mount and proxy config models ([7069372](https://github.com/langchain-ai/langsmith-javascript/commit/70693722064453667fb897bcdf5d9f0f7301ea89))

## [0.11.0](https://github.com/langchain-ai/langsmith-javascript/compare/v0.10.13...v0.11.0) (2026-10-15)


### ⚠ BREAKING CHANGES

* **sandboxes:** split ProxyGCPConfig into workload-identity and service-account variants

### Features

* **configs:** add deletion/enforcement fields and include_all_configs ([7df1ae2](https://github.com/langchain-ai/langsmith-javascript/commit/7df1ae2ca07fa57fcfd0c125fbeacd891ca551ae))
* **evaluators:** add agent_id filter to evaluator spend endpoint ([be176ba](https://github.com/langchain-ai/langsmith-javascript/commit/be176baae685f137b123151de63a2f776f4eb3bb))
* **otel:** send OTLP traces to an Agent environment ([#41](https://github.com/langchain-ai/langsmith-javascript/issues/41)) ([6887a9e](https://github.com/langchain-ai/langsmith-javascript/commit/6887a9efd53bcf7133064946057d053e22d0371e))
* **runs:** add min/max feedback_modified_at filter fields ([bbc9667](https://github.com/langchain-ai/langsmith-javascript/commit/bbc96674b2ee38741b5cadd8002aa571d9e70534))
* **sandboxes:** add Azure Blob mount and Azure proxy auth config support ([457d282](https://github.com/langchain-ai/langsmith-javascript/commit/457d282f6bea6532e1ec5ac0f40671af6826c5ce))
* **sandboxes:** add subject_scope and workload identity fields to AWS and GCP configs ([a5bfcf3](https://github.com/langchain-ai/langsmith-javascript/commit/a5bfcf34b749be2adcc2da2b98124e8deaa8ff49))
* **sandboxes:** split ProxyGCPConfig into workload-identity and service-account variants ([107e756](https://github.com/langchain-ai/langsmith-javascript/commit/107e756766be4c43af75fd883d8a3e47f84e07f5))


### Bug Fixes

* isolate concurrent comparative evaluator run order ([#48](https://github.com/langchain-ai/langsmith-javascript/issues/48)) ([8377ecd](https://github.com/langchain-ai/langsmith-javascript/commit/8377ecdf9038be82365b67bffb03a8065cc04fef))
* preserve NullableHeaders in public declarations ([#50](https://github.com/langchain-ai/langsmith-javascript/issues/50)) ([294751e](https://github.com/langchain-ai/langsmith-javascript/commit/294751e17b0884e7509d893fc54145a3612eb489))

## [0.10.13](https://github.com/langchain-ai/langsmith-javascript/compare/v0.10.12...v0.10.13) (2026-10-13)


### Bug Fixes

* cover all brace-expansion security patch lines ([#45](https://github.com/langchain-ai/langsmith-javascript/issues/45)) ([2c36f4e](https://github.com/langchain-ai/langsmith-javascript/commit/2c36f4e3ecbefc84632cb1a1fd7947a97cce36eb))
* **sdk:** merge AddressApi with Address to ensure easier serialization ([#47](https://github.com/langchain-ai/langsmith-javascript/issues/47)) ([7a46bea](https://github.com/langchain-ai/langsmith-javascript/commit/7a46bea0378aecbe01249a156e12477027897b9a))

## [0.10.12](https://github.com/langchain-ai/langsmith-javascript/compare/v0.10.11...v0.10.12) (2026-10-13)


### Features

* **runs:** add ai_search field and SSE streaming to query endpoints ([da3a95b](https://github.com/langchain-ai/langsmith-javascript/commit/da3a95bae3be74e8fe7af80ec84bfb1f893391e8))
* **sandbox:** accept any JOSE asymmetric algorithm chosen by the JWKS key ([#46](https://github.com/langchain-ai/langsmith-javascript/issues/46)) ([988b7d1](https://github.com/langchain-ai/langsmith-javascript/commit/988b7d1366200930621092198919dad69e157bd9))
* **sandboxes:** add encryption spec and cache/encryption mount variants ([6047b3c](https://github.com/langchain-ai/langsmith-javascript/commit/6047b3c2500b0291a8bb6b8492a15a243198790c))
* **webhooks:** add test_webhook_destination endpoint ([a5c70fd](https://github.com/langchain-ai/langsmith-javascript/commit/a5c70fdb5fac90901a20b2a45a5dc1c43ec71ca9))


### Bug Fixes

* bump vulnerable transitive dependencies ([#43](https://github.com/langchain-ai/langsmith-javascript/issues/43)) ([caa8c27](https://github.com/langchain-ai/langsmith-javascript/commit/caa8c2747356093843f8a57f5ea08fdaed92e9b9))


### Chores

* move sandbox auth options to the bottom of README.md ([#44](https://github.com/langchain-ai/langsmith-javascript/issues/44)) ([d2d2a42](https://github.com/langchain-ai/langsmith-javascript/commit/d2d2a422166c5221df830f841e2ba6cedcc75b40))

## [0.10.11](https://github.com/langchain-ai/langsmith-javascript/compare/v0.10.10...v0.10.11) (2026-10-09)


### Bug Fixes

* **build:** ship CJS and node10 types for langsmith/vitest ([#35](https://github.com/langchain-ai/langsmith-javascript/issues/35)) ([5e450f2](https://github.com/langchain-ai/langsmith-javascript/commit/5e450f2a1194fc9986e3a9f3a84b613413235486))


### Chores

* drop the release-as pin now that 0.10.10 is out ([#34](https://github.com/langchain-ai/langsmith-javascript/issues/34)) ([af20623](https://github.com/langchain-ai/langsmith-javascript/commit/af206234d7c916e42019128ed0f76057ec9d7402))

## [0.10.10](https://github.com/langchain-ai/langsmith-javascript/compare/v0.10.10-rc.1...v0.10.10) (2026-10-09)


### Chores

* switch release-please to the stable channel ([#27](https://github.com/langchain-ai/langsmith-javascript/issues/27)) ([2045b30](https://github.com/langchain-ai/langsmith-javascript/commit/2045b301e50ddd5f0061eafa73fa4d923928a12d))

## [0.10.10-rc.1](https://github.com/langchain-ai/langsmith-javascript/compare/v0.10.4...v0.10.10-rc.1) (2026-10-09)


### Features

* **evaluators:** add code_evaluator_input to code evaluator schemas ([9a972be](https://github.com/langchain-ai/langsmith-javascript/commit/9a972bee1a46c2d730c9abb1d9d3b6f68f57ef7b))
* **feedback:** add feedback_config_id field and expose id on feedback config ([9b627a3](https://github.com/langchain-ai/langsmith-javascript/commit/9b627a38eae8aaf7e52e189d4ca5e5890b530671))
* **runs:** add prompt and completion cost detail metric fields ([c8de715](https://github.com/langchain-ai/langsmith-javascript/commit/c8de715858cea6c4e472502a34f1559820d3d7a8))
* **runs:** add prompt and completion token detail metric fields ([4041fdc](https://github.com/langchain-ai/langsmith-javascript/commit/4041fdc18fbd04cee593d35b48e521f269b2f1f0))
* **sessions:** add resolve endpoint to look up a tracing project by address ([2676daa](https://github.com/langchain-ai/langsmith-javascript/commit/2676daa2bbaf7e3a41760b01ef1ca5e1a2860d9d))


### Bug Fixes

* **ci:** accept the release-please component branch in the PR source check ([#30](https://github.com/langchain-ai/langsmith-javascript/issues/30)) ([c5f7349](https://github.com/langchain-ai/langsmith-javascript/commit/c5f7349cc986a105a5f7c4cc1972d0b469d2832f))
* prepare JS publishing and repair production sync ([cdf8d61](https://github.com/langchain-ai/langsmith-javascript/commit/cdf8d61579ece5ff47276455137b98d9dc957ad5))


### Chores

* cut the js release candidate as 0.10.10-rc.1 ([#32](https://github.com/langchain-ai/langsmith-javascript/issues/32)) ([9fbb8d7](https://github.com/langchain-ai/langsmith-javascript/commit/9fbb8d768ed4e3cd6782c8f8e2056aaa33515954))
