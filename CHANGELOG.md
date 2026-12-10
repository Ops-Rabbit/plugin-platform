# Changelog

## 0.42.0 - Unreleased

- Add optional deployment-scoped loginAccess v1 declaration, dedicated registration/context, result validation, login broker and plugin_access_required readiness state.
- Require host 0.15.0; independent provider approval, session/origin/size/rate/generation enforcement and direct API access checks remain host responsibilities. Providers own all integration configuration and external consent semantics.
- Add schema parity, registration, reference and result-bound tests; update training and compatibility guidance.

## 0.41.0 - Unreleased

- Add optional loginPage v1 on an existing plugin with separate public browser entry and explicit bounded regular-file assets. It can coexist with existing workspaces and tools.
- Export typed host authentication/readiness/acceptance interfaces and strict manifest, acceptance and public inventory validators; require host 0.14.0. Add schema, CLI file checks, executable reference and tests.
- Host authentication, session refresh, policy enforcement, evidence and recovery remain host responsibilities. This release does not implement a host login surface by itself.
- Preserve raw binary bytes in plugin archives so public login logos and fonts survive packaging. Add byte-for-byte ZIP regression coverage.
- Update training and reference documentation; align SDK and CLI at 0.41.0.

## 0.40.0 - Unreleased

- Add workspace signed-in identity and sign-out v1: two opt-in native workspace frontend capabilities. `actor.email.read` adds the signed-in user's own email as `OpsRabbitWorkspaceContext.actor.email`; `session.end` adds `OpsRabbitWorkspaceContext.session.signOut()` (`OpsRabbitWorkspaceSessionV1`), which asks the host to revoke the OpsRabbit session, clear its client state and open the login page. The host requires recent user activation and a mounted workspace; plugins never call authentication endpoints or clear cookies.
- Runtime validation and the published manifest JSON Schema accept both capabilities on standalone and Forms workspaces and reject them when `minimumOpsRabbitVersion` is missing, a pre-release of 0.13.0, or lower than 0.13.0. Export `WORKSPACE_ACTOR_EMAIL_CAPABILITY`, `WORKSPACE_SESSION_END_CAPABILITY` and `WORKSPACE_SESSION_IDENTITY_MINIMUM_OPSRABBIT_VERSION`.
- `PluginFrontendCapability` gains `actor.email.read` and `session.end`. Code that exhaustively switches over, or keys a complete record by, that union needs the new members; existing manifests validate as before. `PLUGIN_FRONTEND_SDK_VERSION` stays `"1"`.
- Add [workspace signed-in identity and sign-out v1](docs/workspace-session-identity-v1.md), an executable reference and a packed clean-consumer verification with strict TypeScript positive and negative consumers. Align SDK and CLI at 0.40.0. Host implementation and publication remain coordinated release dependencies.

## 0.38.0 - Unreleased

- Add embedded identity assertion v1: the optional `identityAssertion` string on `PluginInvocationContext.embeddedChat`. It is a host-signed ES256 compact JWS saying a tool call runs for the verified external user of a widget in a tenant. The host mints one per Embedded Chat tool call, valid for 60 seconds, only when the widget's admin-controlled setting lists the plugin. A plugin may forward it unchanged over HTTPS to its own downstream API, which verifies it against the tenant's public JWKS; it must never be logged, persisted, returned in tool output, or shown to the model or user.
- Document eligibility, claims, the per-tenant JWKS URL and caching, two-step key rotation (prepare, then activate) with a 24-hour grace period, and the downstream verification checklist (including a 300-second lifetime cap and optional `tool_id` binding) with a Node `crypto` example in [embedded identity assertion v1](docs/embedded-identity-assertion-v1.md). Add an executable reference (plugin forwarding and downstream verification) and a packed clean-consumer verification with strict TypeScript positive and negative consumers.
- `createTestContext` accepts `embeddedChat` (`widgetId`, `externalUserId`, optional `identityAssertion`), copied and frozen, and rejects empty ids and an assertion that is not a compact JWS. `createAuthorizedTestContext` keeps only the widget identity for declared actions and drops `embeddedChat` for scheduled jobs and undeclared actions, because only tool calls receive the assertion. The testing entry point exports `TestEmbeddedChatOptions`.
- No manifest capability, JSON Schema change or `minimumOpsRabbitVersion` gate: the field is optional and absent on older hosts, so existing manifests and plugins are unchanged. Align SDK and CLI at 0.38.0. Host implementation and publication remain coordinated release dependencies.

## 0.37.0 - Unreleased

- Add `tenantProvisioning/v1`, a browser broker on `OpsRabbitWorkspaceContext.tenantProvisioning` for native workspaces that request `tenant.provisioning.manage`. Deployment admins can check authority, create a customer (tenant, first admin, admin access and enablement of the calling plugin) in one host transaction, reset the first admin's temporary password, list, read and update tenants the plugin provisioned, and upload and read the tenant logo.
- Results carry a host-generated temporary password only on the response that issued it; replays carry none. Request types have no password field.
- Display names in requests reject control characters, invisible formatting characters, bidirectional overrides, blank-looking fillers, tag characters, variation selectors other than U+FE0E and U+FE0F, other format controls above U+FFFF and unpaired surrogates; emoji (including zero-width-joiner sequences) and the zero-width non-joiner stay allowed. Host-owned names and emails in results are only checked for safe text. `validate*V1` and `parse*V1` reject non-enumerable properties and extra array properties instead of skipping them. Email local parts reject leading, trailing and doubled dots. An omitted `listTenants` request is the first default-sized page; `null` is rejected. `getLogo` returns `null` for a tenant without a logo, published as `#/$defs/getLogo`. Published patterns behave the same with or without the regex `u` flag.
- Validate the declaration in runtime validation and the published manifest JSON Schema: the capability and the frontend capability must be declared together, the navigation must be a `plugin_workspace` that is not admin-only, and `minimumOpsRabbitVersion` must be 0.12.0 or later. Existing manifests are unchanged.
- Publish `tenant-provisioning-request-schema` and `tenant-provisioning-result-schema`, `validate*V1` and frozen-copy `parse*V1` functions, open error codes, an in-memory `createTestTenantProvisioningService` fake, an executable reference and a packed clean-consumer verification.
- `PluginFrontendCapability` gains `tenant.provisioning.manage`. Code that exhaustively switches over, or keys a complete record by, that union needs the new member; manifest validation results for existing plugins are unchanged.
- Align SDK and CLI at 0.37.0. Host implementation and publication remain coordinated release dependencies.

## 0.36.0 - Unreleased

- Add the optional `feedbackComment` field to `ChatTurnRecordV1`: the comment a user wrote with their answer feedback, bounded by `CHAT_TURN_RECORDS_MAX_FEEDBACK_COMMENT_LENGTH` (2000 code points), never empty, and `null` when there is no comment or no feedback.
- The field is optional, so `chatTurnRecords/v1` stays backward compatible: hosts without comment support remain valid, and plugins must treat a missing comment like `null`. The result JSON Schema and `validateChatTurnRecordsResult` accept it and reject empty, overlong, non-string, or feedback-less comments.
- Comments are user-written content: hosts return them only through the audited broker, and plugins must not store, log, or audit them. Align SDK and CLI release versions at 0.36.0.

## 0.34.0 - Unreleased

- Preserve existing generic/void adapter contexts by making the reference-bearing send context an explicit opt-in generic with a backward-compatible default.

- Freeze original reference request bindings across async lookup and detach validated results; count malformed resolver calls toward the invocation limit. Verify packed public declarations with positive and negative strict TypeScript consumers.

- Add optional adapter-only `messagingReferences/v1` lookups for trusted Teams routing and confirmed outgoing messages in the current host chat, with live host authorization and existing data lifecycle.
- Publish bounded request/result schemas, validators with request binding, executable reference, test harness and packed-consumer checks. Existing messaging inputs, receipts and older adapters remain compatible.
- Align SDK and CLI at 0.34.0. Host implementation and publication remain coordinated release dependencies; no new auth or database migration is required by the contract.

## 0.33.0 - Unreleased

- Add the read-only `chatTurnRecords/v1` broker so deployment interaction policies can show administrators the user question and answer feedback for turns they admitted, without storing message content.
- Validate the `chatTurnRecords` declaration and its `chatTurnAdmission`, `deploymentAdminWorkspace`, and `audit` dependencies in runtime validation and the published manifest JSON Schema.
- Publish request and result JSON Schemas, plus validators that also enforce request membership, request order, RFC 3339 UTC timestamps, and cross-field rules.
- A manifest that declares `chatTurnRecords` must set `minimumOpsRabbitVersion` 0.11.0 or later. Existing manifests are unchanged.
- Define the error contract (400, 429, 500) and the per-invocation read limit. The broker is available only to admin workspace routes, never to deployment admin actions.
- Add an executable reference and a packed clean-consumer verification. Align SDK and CLI release versions at 0.33.0.
- Adopt the [October 21, 2026 Node.js security release](https://nodejs.org/en/blog/vulnerability/october-2026-security-releases). The repository and generated starter `.nvmrc` now select Node 24.22.1, so platform CI, publishing and generated plugin CI/release workflows run on a patched runtime.
- Raise the SDK, CLI and generated starter `engines.node` range to `^22.23.4 || ^24.22.1 || >=26.12.1`. Unpatched 22.x, 24.x and 26.x releases and the end-of-life 23.x and 25.x lines are no longer declared as supported. Existing generated plugin repositories should update their `.nvmrc` and `engines.node` to match.
- Upgrade repository tooling to pnpm 12.14.0, TypeScript 6.0.3, ESLint 10.12.0, typescript-eslint 8.71.2, Vitest 5.0.5, Prettier 3.9.10, Ajv 8.20.0 and `@types/node` 24.19.2. pnpm 12 replaces `onlyBuiltDependencies` with `allowBuilds`. TypeScript stays on 6.0.x until typescript-eslint supports TypeScript 7. Versions respect the workspace's seven-day `minimumReleaseAge`.
- Update the CLI's `fflate` dependency to 0.8.3.
- Generated starters now depend on TypeScript `^7.0.2`, Vitest and `@vitest/coverage-v8` `^5.0.5`, happy-dom `^21.0.3` and `@types/node` `^22.20.5`. Their tsconfig declares `"types": ["node"]`, which TypeScript 6 and later require. The `forms-insights` and `native-workspace` starters add tests for branches that Vitest 5 coverage now counts.
- Pin `actions/checkout` v7.0.1, `actions/setup-node` v7.1.0 and `actions/upload-artifact` v7.0.2 by commit SHA in platform and generated workflows. Pin `actions/attest-build-provenance` v4.2.2 in the generated release workflow.

## 0.32.0 - Unreleased

- Add the optional `documentCapture` capability. A plugin binds `external` actions or scheduled jobs. The host fetches a public HTTPS URL under tenant Web Access policy and returns canonical text with lineage: requested and final URL, redirect count, byte and text SHA-256, and extractor identity. Expected failures resolve as typed `{ ok: false }` results; cancellation rejects with the invocation signal's reason.
- Publish JSON Schema and runtime validation, `parsePluginDocumentCaptureUrlRequestV1`, `parsePluginDocumentCaptureResultV1` (optionally bound to its request), `verifyPluginCapturedDocumentTextV1`, a capability-scoped test harness, and the `document-capture` starter.
- Requests accept two optional tighten-only hints. `maxResponseBytes` (16,384–10,485,760) lowers the response-size limit and `timeoutMs` (1,000–120,000) shortens the whole-capture deadline. Neither can raise a tenant or host limit. A result bound to its request must have `byteLength` within `maxResponseBytes`; any result's `byteLength` is at most 10,485,760.
- Validators read own data properties once, reject accessors, non-plain objects, sparse arrays, lone surrogates and control characters, and return frozen copies. Error and warning codes are open for forward compatibility; content types, formats and the document shape are closed.
- A manifest that declares `documentCapture` must set `minimumOpsRabbitVersion` 0.10.0 or later. Existing manifests are unchanged. Align SDK and CLI release versions at 0.32.0.

## 0.31.1 - 2026-10-17

- Align admin-workspace icon JSON Schema with the same supported icon list enforced at runtime.
- Add the `siren` navigation/admin-workspace icon to the public enum, runtime validation and manifest schema for distinct operational incident navigation. Requires a host that renders this icon key.

## 0.31.0 - Unreleased

- Add the optional `agentRuns` capability: manifest permission bindings for host-executed tenant agent runs with typed start, get and cancel brokers and host-attested completion handlers.
- Keep limits, tools and skills as host policy: bindings declare no limits, tools or skills, and the host decides what each run may use.
- Add the capability-gated `agent.runs.observe` browser service with strict state and event validators; observed snapshots omit the run request.
- Publish JSON Schema and runtime validation with field-level issues, request/output-schema validators, a capability-scoped test harness and observation fixture, and the `agent-run` starter.
- `parsePluginAgentRunRequestV1` returns a `PluginAgentRunAcceptedRequestV1` and applies the host byte limit after preset resolution. Caller instructions share the 12,288-character preset bound, and the canonical digest form omits `undefined`-valued keys. Run JSON rejects only own `__proto__` keys, so `constructor` and `prototype` are ordinary data keys. Run JSON must be a tree: shared or cyclic object and array references are rejected, including an object shared between `inputs` and `outputSchema`. Request fields and run JSON must be data properties, and arrays cannot carry their own `toJSON`, so the validated value is the one measured and digested. Observed agent output is not limited by array length or object width.
- Existing manifests, registrations and native workspaces are unchanged. Standalone (`plugin_workspace`) workspaces may also request `agent.runs.observe`. Align SDK and CLI release versions at 0.31.0.

## 0.30.0 - 2026-10-17

- Declare localized Inbound business configuration without delegating host checkbox/grant ownership to plugins. Validate referenced tenant-admin read/write actions, supported providers, resource kinds and reserved core controls.
- Add bounded configuration schemas and optimistic binding revision/incarnation fences, source incarnation catalog metadata, CLI localization checks, an executable reference and packed clean-consumer verification.

## 0.29.0 - 2026-10-16

- Add standalone specialist workspaces without Forms starter/entitlement requirements.
- Define namespaced plugin resources, host-authorized query/paging/aggregate boundaries, transaction-bound registration and binding configuration, and shared retention/deletion contracts.
- Add optional tenant-model enrichment contracts with request/output validation and protected identity fields.
- Add executable reference, schema parity tests and an outside-workspace packed consumer. Host enforcement and dependent incident plugin implementation remain coordinated work.

## 0.28.0 - 2026-10-16

- Add versioned, tenant-bound Inbound lifecycle subscriber contracts, bounded event schema and runtime validation, declaration/registration parity, and an executable delivery-boundary reference.
- Document durable delivery, cancellation, deletion fences and host authorization responsibilities.
- Align SDK/CLI release inventory at 0.28.0. Host integration and the incident plugin remain coordinated work; the contract alone does not deliver events.

## 0.27.0 - 2026-10-15

- Add optional provider-root thread ids and explicit thread-reply capability flags to channel messaging v1.
- Preserve new-message compatibility and require unsupported replies to fail closed rather than start another message.
- Update request schema, validators, executable reference, parity/consumer tests and host responsibilities.
- Align SDK and CLI release versions at 0.27.0.

## 0.26.0 - 2026-10-15

- Add versioned channel messaging broker and provider adapter contracts for reusing saved inbound credentials without exposing secrets to tools.
- Publish bounded message validation and JSON Schema, an executable reference, and packed clean-consumer verification.
- Keep tenant, actor, agent, destination allowlists, live authorization, approval, audit and deletion responsibilities in the host.
- Align SDK, CLI and generated consumer versions at 0.26.0.

## 0.25.0 - Unreleased

- Add a versioned, optional persona host contract for the reviewed Data Insight SQL provider, with active tenant group/user directory and host-managed dashboard policy materialization.
- Validate the `personaHost` manifest declaration in TypeScript runtime validation and published JSON Schema; add a typed executable reference and test harness coverage.
- Keep tenant/role authorization, policy writes, audit, and dashboard lifecycle in the host. Align SDK and CLI release versions at 0.25.0.

## 0.24.0 - Unreleased

- Add optional execution-scoped `onUpdate` to public tool handlers, preserving
  existing handlers and final results.
- Reuse the existing `PluginToolOutput` contract for partial results; no new
  payload, schema, validation API, manifest flag or status tool is required.
- Demonstrate progress and absent-callback compatibility in `basic-readonly`.
- Align SDK, CLI and generated consumer version inventory at 0.24.0.

## 0.23.0 - 2026-10-06

- Add channel approval delivery/state contracts, stable external actor attribution,
  one-time decision validation and equivalent published JSON Schema.
- Add an executable reference and outside-workspace packed consumer verification.
- Add separately leased parent-deletion cleanup work, minimal-locator validation
  and durable deleted/already-absent outcomes for both the card and receipt.
- Define host authorization, atomic audit, fenced delivery recovery and parent
  lifecycle responsibilities. SDK and CLI release versions are aligned at 0.23.0.

## 0.22.0 - 2026-09-23

- Add an optional, bounded `presentation` sidecar to a tagged plugin tool
  result. It can request a named native client action and/or a small set of
  opaque suggested-question ids without encoding a URL, model instruction, or
  authorization decision.
- Keep presentation host-controlled: the host validates its own per-surface
  action and tool allowlists, rechecks the active user before rendering or
  executing anything, and ignores unsupported metadata.
- Add contract validation, reference guidance, and release coverage. Existing
  plugins using `toolResult(text, value)` remain wire-compatible.

## 0.21.1 - 2026-09-22

- Align the dashboard-template query bound with the existing 40-widget bound so complete plugin-owned dashboards can provide one governed query per widget.

## 0.21.0 - 2026-09-22

- Let dashboard templates declare plugin-native saved-query references executed through one manifest-declared viewer read action.
- Let read-only Forms actions map one stable top-level input field to a namespaced Data Insight authorization reference.
- Require governed plugin-native queries to appear in `authorization.references.saved_queries`; declarations remain non-granting and plugins must repeat attestation and catalog checks.
- Extend runtime validation, JSON Schema, the executable `forms-insights` starter, documentation, packaging, and clean-consumer coverage.

## 0.20.0 - 2026-09-22

- Add a versioned, host-attested `dataInsightAuthorization` invocation context with bounded policy, group subject, mode, dashboard, and namespaced stable-reference fields.
- Let dashboard templates declare plugin-owned authorization policy keys and stable reference catalogs without granting access; the host remains responsible for actor revalidation, tenant/group membership, grants, audit, and lifecycle.
- Let plugins supply optional policy labels and descriptions for generic host administration surfaces without making presentation text an authorization input.
- Add strict runtime and JSON Schema validation, a packaged authorization-context schema, and an executable `forms-insights` starter example.

## 0.19.0 - 2026-09-18

- Add optional `navigation.section` with Primary (default), Operations, Control
  and Platform placement; strict schema/runtime validation, public enum/types,
  starter demonstration and compatibility documentation. Placement does not
  confer permissions or make a Control entry admin-only.
- Add independent `navigation.adminOnly` for tenant-admin-only menu and workspace
  viewing; retain separate runtime tool, schedule and Forms authorization.
- Document the host 0.6.0 `skill_connection_exec` contract for plugins that distribute executable provider skills.

## 0.18.0 - 2026-09-01

- Add a public governed structured-classification broker for explicitly bound
  plugin actions and scheduled jobs, with configurable classes, qualification
  requirements, evidence provenance, bounded requests, and explicit timeout and
  unavailable outcomes.
- Add runtime and manifest validation, authorized test-harness support, the
  executable `structured-classification` starter, clean-consumer inventory, and
  contract, user-guide, training-course, and release documentation.

## 0.17.2 - 2026-08-30

- Allow Forms starter list filters to reference the supported `system_status`
  and `system_workflow_stage` fields while continuing to reject unsupported
  system fields.

## 0.17.1 - 2026-08-29

- Recognize the host's direct `stage_transition / approval / awaiting_review / approved`
  tuple as governed approval provenance while retaining immutable content hashes,
  structured-review hashes, reviewer identity, and source-revision binding.

## 0.17.0 - 2026-08-29

- Add the closed native-workspace `plugin.actions.invoke` capability and typed
  `context.pluginActions.invoke` broker for current-plugin declared actions.
- Update the native-workspace starter to demonstrate host-governed action
  invocation without plugin or tenant overrides.

## 0.16.1 - 2026-08-28

- Align governed Forms approval provenance with the persisted
  `stage_transition / approval / in_review / approved` workflow tuple.
- Expose raw workflow transition and approved-content provenance fields to
  public plugin Forms consumers.

## 0.16.0 - 2026-08-28

- Add typed, read-only IMAP Connection selectors and invocation-scoped
  `connections.materialize` access.
- Add bounded plugin-owned Knowledge deletion, search, and exact metadata-family
  retrieval contracts.
- Expose immutable Forms approval provenance and content hashes to publication
  actions.
- Add the executable `connection-knowledge-review` adapter-boundary starter,
  revision cleanup, reranking, packaging coverage, clean-consumer verification,
  and host-boundary guidance.

## 0.15.0 - 2026-08-27

- Add host-owned Administration navigation for declarative deployment-admin workspaces.
- Keep menu routes, localization, enablement, and authorization bounded by the host.

## 0.14.0 - 2026-08-26

- Add versioned deployment interaction-policy contracts for transactional chat
  admission, composer status, declarative admin workspaces, identity-directory
  reads, transactional audit, subject lifecycle, and plugin localization.
- Validate manifest and runtime registration parity, admin-only references, and
  packaged localization bundles.
- Add the executable `interaction-policy` starter and clean-consumer coverage.

## 0.11.2 - 2026-08-17

- Add the optional `presentation.show_date_range` dashboard-template contract.

## 0.11.1 - 2026-08-16

- Add `menu` placement for host-rendered plugin Data Insights dashboards.
- Keep menu dashboards separate from application records and reject tab-only
  default/preference fields for menu placement.

## 0.11.0 - 2026-08-16

- Add the versioned, framework-neutral native workspace manifest and browser ABI.
- Validate entry, stylesheet, and asset declarations plus referenced regular files and size limits.
- Add the executable `native-workspace` starter and host-boundary guidance.

## 0.10.0 - 2026-08-12

- Add optional immutable `conversationBindings` and separately verified `embeddedChat` identity to plugin invocation context for deterministic, authorizable Embedded Chat tool calls.
- Bindings remain untrusted input; hosts and plugins continue to enforce tenant and resource authorization independently.

## 0.9.0 - 2026-08-06

- Add a declared, host-managed Knowledge write broker for plugin-owned sources,
  bounded text-document upserts, and explicit index publication.
- Add the executable `knowledge-publisher` starter and test-harness support.

## 0.8.1 - 2026-07-26

- Add declarative read-only Forms fields and plugin-route computed value sources.

All notable public package changes are documented here. This project follows
semantic versioning for the SDK contract and CLI.

## 0.8.0 - 2026-07-26

- Expand the trusted Forms-workspace navigation icon catalog so plugins can
  choose a semantic icon directly, including `receipt` for quotation and
  billing workspaces.
- Keep navigation icons as validated keys rather than accepting arbitrary
  markup or asset paths that the host cannot safely render.

## 0.7.1 - 2026-07-19

- Add the generated `forms-insights` reference with Forms metadata, analytics
  and template catalogs, editable dashboard defaults, and clean-consumer tests.
- Document first-use dashboard materialization, grant-aware layout editing,
  Records-tab drill-through, and generic agent catalog/query tools.
- Preserve the script-compatible `examples list` output and add descriptive
  `examples list --verbose` output.

## 0.7.0 - 2026-07-19

- Add the public Forms Insights workspace manifest contract, dashboard-template
  types, strict manifest validation, JSON Schema support, and host compatibility
  guidance.
- Support metric, table, text, bar, line, area, pie, donut, and scatter template
  widgets through caller-scoped Forms analytics.

## 0.6.1 - 2026-07-18

- Require a valid Drizzle migration journal whose entries exactly match the
  declared SQL migration files.
- Include the required journal in the generated service-ingress starter and in
  packaged plugin archives.
- Prevent database plugins that would fail OpsRabbit deployment from passing
  CLI validation and release packaging.

## 0.6.0 - 2026-07-18

- Add generic, strictly validated `requiredEntitlements` manifest metadata so a
  plugin declares its own license requirements without plugin-id branches in
  host core.
- Document that the host owns entitlement recognition, license state, UI
  suppression, activation enforcement, and audit.
- Update the generated Forms-workflow reference to require `configured_forms`.
- Add authenticated internal plugin ingress with exact method, scope, and body
  limit declarations.
- Add public schema-confined relational storage and governed object-store broker
  contracts, migration asset validation, and a generated service-plugin starter.
- Add generic Form-record placement for executable plugin actions, a
  module-scoped Forms broker, and explicit Data Insight catalog discovery.
- Add optional plugin-scoped Forms creation idempotency keys for safely
  replaying durable ingress events after partial failures.
- Package only the manifest-declared migration directory, preventing
  unvalidated sibling migration assets from entering release archives.

## 0.5.1 - 2026-07-18

- Republish the complete Forms-workflow contract after npm `0.5.0` was
  published before the workflow validator, JSON Schema, and generated starter
  reached `main`. Consumers using `navigation.workflow` must use `0.5.1` or
  newer.

## 0.5.0 - 2026-07-17

- Add the public generic Forms-workflow navigation contract, setting and starter
  cross-validation, schema support, documentation, and generated reference starter.
- Add repository and generated-plugin `AGENTS.md` rules requiring every future
  public core capability to ship with contracts, schemas, validation, docs,
  starters, and clean-consumer coverage.
- Add a public `release` command that enforces manifest, package, and immutable
  `vX.Y.Z` tag alignment.
- Include a tagged GitHub Release workflow in every generated plugin repository.
- Produce a deterministic plugin ZIP, SHA-256 checksum, SPDX 2.3 SBOM, release
  metadata, and GitHub artifact-provenance attestation from the scaffold.

## 0.4.0 - 2026-07-17

- Add validated declarative Forms starter packs to the public manifest contract,
  packaging flow, generated repositories, and in-memory test harness.

## 0.3.0 - 2026-07-17

- Add public Forms workspace navigation declarations and validation.

## 0.2.0 - 2026-07-16

- Make the JSON manifest authoritative and remove duplicated manifest metadata
  from runtime source definitions.
- Add named, risk-aware declarations for tools, actions, routes, scheduled jobs,
  widgets, settings, and tenant-record collections.
- Align public job, widget, role, actor, cancellation, configuration, and storage
  contracts with the OpsRabbit host adapter.
- Reject traversal entrypoints and undeclared, duplicate, or inconsistent
  registrations before activation.

## 0.1.0 - 2026-07-16

- Introduce the public plugin SDK, manifest schema, validation, compatibility,
  package inventory, and in-memory test harness.
- Introduce the CLI with read-only, operational-action, scheduled-job, and
  managed-tenant-record starter/reference plugins.
- Add deterministic release ZIPs, clean-consumer verification, CI, and guarded
  npm publication from `main` using trusted publishing.

# Changelog

## 0.12.0 - 2026-08-20

- Add the public `knowledgeEmailProcessor` V1 capability and registration contract for host-invoked IMAP Knowledge processing.
- Add provenance and candidate-result validators that reject invented evidence and unknown candidate IDs.
- Add the executable `knowledge-email-processor` starter and clean-consumer coverage.
- Extend Knowledge email processor V1 context with an optional host-managed structured LLM classifier.

## 0.13.0 - 2026-08-20

- Extend Knowledge email processor V1 context with an optional host-managed structured LLM classifier.
