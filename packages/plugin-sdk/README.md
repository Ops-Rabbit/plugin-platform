# `@opsrabbit/plugin-sdk`

SDK 0.25.0 adds optional, versioned persona host helpers for the reviewed Data Insight SQL provider. See [persona host helpers](../../docs/persona-host-v1.md). SDK 0.24.0 added optional tool progress through `run(input, context, onUpdate?)`.
Use `onUpdate?.('Checking data')` with the existing `PluginToolOutput` contract;
existing two-argument handlers remain compatible. Supporting hosts forward updates
only during that authorized execution. See [the contract](../../docs/plugin-contract-v0.24.md).

The `ChannelApprovalServiceV1` capability delivers one-time human
decisions to supporting channel hosts. `ChannelApprovalDecisionV1`,
`validateChannelApprovalDecision` and `CHANNEL_APPROVAL_DECISION_SCHEMA` preserve
stable external actor identity and reject privilege-bearing fields. The host owns
authorization, audit, persistence and execution; provider adapters verify their
authenticated interaction and current human conversation access. See the
[contract](https://github.com/Ops-Rabbit/plugin-platform/blob/main/docs/plugin-contract-v0.23.md).
This capability requires SDK 0.23.0 and a supporting host.
Parent deletion uses separately leased `ChannelApprovalCleanupV1` tombstones,
`claimCleanups`, `completeCleanup` and `failCleanup`. Cleanup removes both card
and receipt without posting deleted review content. The SDK exports its strict
validator and `@opsrabbit/plugin-sdk/channel-approval-cleanup-schema`; cleanup
failures cannot be acknowledged as successful removal.

`PluginFormsWorkspaceNavigation.section` and `PLUGIN_NAVIGATION_SECTIONS`
describe optional Primary, Operations, Control or Platform placement. Omission
defaults to Primary in supporting hosts. Menu placement does not grant access.

The SDK includes the `frontend.native_workspace` manifest contract and the
framework-neutral `OpsRabbitWorkspaceModule` browser ABI. See
[`plugin-contract-v0.11.md`](../../docs/plugin-contract-v0.11.md) and the
generated `native-workspace` starter for build and trust-boundary guidance.
Native workspaces may declare `plugin.actions.invoke` and call
`context.pluginActions.invoke(actionId, input?)`. This broker can invoke only an
action declared by the currently mounted plugin; it accepts no plugin or tenant
override. The host retains live authorization, tenant binding, package-generation
checks, action validation, execution, and audit.
See [Plugin Contract 0.17](../../docs/plugin-contract-v0.17.md).

Deployment interaction policies use the versioned `chatTurnAdmission`,
`chatComposerStatus`, `deploymentAdminWorkspace`, `subjectLifecycle`, and
`localization` contracts. The host owns authentication, authorization, queue and
transaction boundaries, schema confinement, and UI rendering. See the generated
`interaction-policy` starter and Plugin Contract 0.14.
Dedicated host-owned menu entries for those workspaces are defined by Plugin Contract 0.15.

The stable public contract for building and testing OpsRabbit plugins without
checking out the OpsRabbit product source.

```ts
import { definePlugin, toolResult } from "@opsrabbit/plugin-sdk";

export default definePlugin({
  tools: [
    {
      id: "hello",
      description: "Returns a greeting.",
      risk: "read",
      audience: "all",
      requiredPermission: "read",
      async run(input: { name: string }) {
        return toolResult(`Hello, ${input.name}`, { name: input.name });
      },
    },
  ],
});
```

`opsrabbit.plugin.json` is the authoritative identity and capability declaration.
The entrypoint registers behavior only; the host compares it with the manifest
before activation. A matching manifest declaration for the tool above is:

```json
{
  "capabilities": {
    "tools": [
      {
        "id": "hello",
        "risk": "read",
        "audience": "all",
        "requiredPermission": "read"
      }
    ]
  }
}
```

Use `@opsrabbit/plugin-sdk/testing` for an in-memory invocation context and
contract assertions. Use `@opsrabbit/plugin-sdk/packaging` for deterministic
package inventories and digests.

`toolResult(text, value, presentation?)` preserves a concise agent-visible
message alongside a structured JSON value. Its tagged shape is recognized by
the host without guessing based on ordinary business fields. The optional
presentation sidecar is for native, host-generated UI only:

```ts
return toolResult(
  "Vehicle information is ready.",
  { vehicleId: "V100" },
  {
    clientAction: {
      target: "vehicle_summary",
      labelKey: "chat.cta.vehicle_summary",
      resourceRef: "V100",
    },
    suggestedFollowUpIds: ["vehicle_service_history", "vehicle_parts"],
  },
);
```

`target`, `labelKey`, `resourceRef`, and follow-up ids are strictly bounded
identifiers. They are not URLs, executable code, authorization grants, or model
text. A host may emit a native event only after it validates the plugin result
and its own current-user/surface allowlists; unsupported values must be ignored.
The optional sidecar has no manifest declaration, so existing plugins using
`toolResult(text, value)` remain compatible. Returning an ordinary JSON value
also remains supported. See [Plugin Contract 0.22](../../docs/plugin-contract-v0.22.md).

The SDK intentionally contains no OpsRabbit backend, authentication, database,
runner, licensing, or deployment implementation. Capability declarations are
requests reviewed and enforced by the host; they never grant access by themselves.

Chat tool invocations may include `context.conversationBindings`, an immutable
JSON object selected when an Embedded Chat conversation starts. Use it for
deterministic routing hints such as `workspaceId` without relying on the model to
copy a prompt value into tool arguments. Bindings are untrusted browser input,
may be absent, and never grant access. For Embedded Chat, the separately verified
`context.embeddedChat.externalUserId` and `widgetId` identify the token subject;
validate the requested binding against that identity, `context.tenantId`, and the
plugin's authorization source before selecting data.
Never place credentials or secrets in bindings.

### Embedded Chat identity assertion

SDK 0.38.0 adds the optional `context.embeddedChat.identityAssertion`
([embedded identity assertion v1](../../docs/embedded-identity-assertion-v1.md)).
It is a host-signed ES256 compact JWS saying the tool call runs for
`externalUserId` of `widgetId` in `tenantId`. The host mints one per tool call,
valid for 60 seconds, and only when the widget's identity assertion setting lists
this plugin; otherwise, and on older hosts, the field is absent. There is no
manifest capability or `minimumOpsRabbitVersion` gate.

```ts
const assertion = context.embeddedChat?.identityAssertion;
const headers: Record<string, string> =
  assertion === undefined ? {} : { "x-example-user-assertion": assertion };
```

Forward it unchanged, over HTTPS, only to the plugin's own downstream API that
is its audience. Never log it, persist it, return it in tool output, or show it
to the model or user. The downstream API verifies the signature against the
tenant's JWKS and checks `iss`, `aud`, lifetime (at most 30 seconds of clock
skew), `plugin_id`, `widget_client_id` and `external_user_id`; the contract
document has the checklist, a Node `crypto` example, and key rotation rules.
In tests, pass `embeddedChat` (with or without `identityAssertion`) to
`createTestContext` and cover both the present and the absent case.

Forms-backed plugins may declare a host-rendered workspace through the optional
`navigation` manifest field. The host validates the `/apps/<module>` path,
supported icon, module key, and referenced title/icon settings. Navigation is
discoverability metadata only and never grants Forms-record or host-service access.

Forms-backed plugins may also declare a `formStarterPack` pointing to a strict
JSON asset under `./forms/`. Use `validateFormStarterPack` in unit tests and the
published `@opsrabbit/plugin-sdk/form-starter-pack-schema` in editors or other
tooling. Starter assets contain host-rendered form and list definitions only;
they cannot contain executable code, SQL, migrations, tenant data, or access
policy. See the repository's Plugin Contract 0.4 guide for the complete shape.
Fields may declare `readOnly: true`; a read-only non-attachment field may also
declare a bounded plugin-route `valueSource` with explicit dependencies so the
host can refresh a derived display value without allowing user edits. The host
continues to authorize the route and validate persisted values.

A Forms workspace may declare `navigation.workflow` to identify its root starter,
JSON stage-model setting, and optional string/number record-number settings. The
host, not plugin code, owns root and follow-up persistence, transitions,
authorization, concurrency, numbering, and audit. See Plugin Contract 0.5 and
the generated `forms-workflow` starter.

A Forms-backed plugin may declare `dataInsight.templatesRoute` and a tab- or
menu-based `dataInsight.workspace`. Menu placement gives Insights a separate
navigation entry immediately before the plugin workspace. The templates route returns the exported
`DataInsightDashboardTemplateCatalog` wire shape: bounded semantic query JSON,
widget references, layout hints, and suggested questions, never SQL. The host
validates the route and configured default template, executes queries through
the caller-scoped Forms analytics boundary, and owns any per-user default-tab
preference. On first authorized use, the host materializes the template as
normal saved queries and an editable Data Insight dashboard. Dashboard grants
control rendering and layout writes; query-backed widgets may drill into the
matching caller-visible list in the plugin's Records tab. Agents use the host's
generic Data Insight catalog and bounded query tools rather than plugin-specific
SQL or query tools. A referenced `enabledSetting` must be a declared boolean
setting. See Plugin Contract 0.7 and the generated `forms-insights` starter.
Validate analytics output with `validateFormsAnalyticsCatalog` and
`validateDataInsightDashboardTemplateCatalog`. The matching published JSON
Schemas are available from
`@opsrabbit/plugin-sdk/forms-analytics-catalog-schema` and
`@opsrabbit/plugin-sdk/data-insight-template-catalog-schema` for editor and CI
validation; runtime validation additionally checks duplicate identifiers and
query/widget references that JSON Schema cannot express.

A template may declare `authorization.policy_key`, optional plugin-owned
presentation text in `authorization.label` and `authorization.description`, and
bounded, namespaced stable `authorization.references`. Labels and descriptions
are never authorization inputs, and the identifiers are declarations, not grants. For
an authorized dashboard, dashboard-chat, or governed resource action, the host
may provide `context.dataInsightAuthorization` after revalidating the active
tenant, actor, group membership, dashboard policy, and allowed reference subset.
Validate hand-built or persisted attestations with
`validateDataInsightAuthorizationContext`; the matching JSON Schema is exported
as `@opsrabbit/plugin-sdk/data-insight-authorization-context-schema`. Plugins
must still reject references absent from the attestation and their own catalog.

SDK 0.21 also permits a template query to declare
`plugin_query.saved_query_id` (plus an optional datasource id) when the manifest
names a viewer/read `dataInsight.pluginQueryAction`. Governed native query ids
must be listed in `authorization.references.saved_queries`. A read-only Forms
action may declare `dataInsightAuthorization: { namespace, inputField }` so the
host can authorize one stable top-level input before invoking the plugin. The
plugin must repeat both attestation and current-catalog checks.

Plugins may declare `requiredEntitlements` as a bounded list of host-defined
license keys. The host requires every key before exposing or activating the
plugin and continues to enforce entitlement state on backend invocation paths;
the manifest declaration never grants a license. See Plugin Contract 0.6.

Service plugins may additionally declare authenticated `ingressRoutes`, a
schema-confined `database`, and a tenant-scoped `objectStore`. The host supplies
opaque token principals, broker objects, and short-lived direct-upload URLs; it
does not expose database or object-store credentials. See Plugin Contract 0.6
for the mandatory authorization and confinement boundary.

Trusted plugins may declare `capabilities.knowledge.write: true` to request the
optional `context.knowledge` broker for plugin-owned source and document
publication. The host retains tenant and source isolation, administrator
authorization, indexing, retention, and audit; search access and agent-source
assignment are separate grants. See Plugin Contract 0.9 and the generated
`knowledge-publisher` starter.

Version 0.16 also supports typed, read-only IMAP Connection selectors through
`capabilities.connections.selectors`. The host resolves the selected Connection
only for an authorized invocation and exposes it through
`context.connections.materialize({ selector })`; plugins must never persist or
log the returned values. The Knowledge broker adds bounded `search` and
`fetchByMetadata` reads so a matching semantic section can be expanded to its
exact approved family. Forms submissions expose immutable approval transition,
reviewer, revision, and content hashes for publication gates. See Plugin
Contract 0.16 and the generated `connection-knowledge-review` starter.

### Knowledge email processors

Plugins that deterministically classify and enrich host-owned IMAP evidence declare
`capabilities.knowledgeEmailProcessor.schemaVersion: "1"` and register one
`knowledgeEmailProcessor`. This capability does not grant Knowledge write, database,
object-store, network, or attachment access. The host authorizes and bounds input,
validates source offsets and candidate IDs, persists evidence and embeddings, and
falls back to generic email processing when the processor is unavailable.

Use the `knowledge-email-processor` starter for a conservative implementation that
preserves evidence and defaults to `general_message` with unknown resolution status.
`context.classifyWithLlm` is optional and host-managed. Use it only as a bounded fallback after deterministic processing; never require provider credentials in plugin settings, and validate the returned class and status against the plugin's configured allowlist.

### Governed structured classification

Version 0.18 exposes optional `context.structuredClassification` to action and
scheduled-job ids explicitly bound in `capabilities.structuredClassification`.
Requests provide bounded content, instructions, configurable stable classes with
qualification requirements, evidence, and a deadline. Completed results use only
supplied class and evidence keys and include confidence, reason, and missing
evidence. Timeout and unavailability are explicit outcomes. The host owns model
selection, credentials, policy, authorization, quotas, cancellation, validation,
and audit; plugins retain deterministic qualification and human-review gates.
The broker resolves `timeout` for its requested or host-enforced deadline, while
cancellation of the enclosing invocation rejects with the exact
`context.signal.reason`. Do not catch and convert invocation cancellation into a
classification fallback.

Published request and result JSON Schemas are available from
`@opsrabbit/plugin-sdk/structured-classification-request-schema` and
`@opsrabbit/plugin-sdk/structured-classification-result-schema`. JSON Schema
validates the standalone wire shape; runtime validation additionally enforces
UTF-8 byte limits, unique class and evidence keys, and request-relative class and
evidence references.

## Agent runs v1

SDK 0.31.0 exports `PluginAgentRunsServiceV1`, completion and observation types, and request, output-schema and state validators. See [host responsibilities and reference](../../docs/plugin-agent-runs-v1.md). Runtime availability requires an implementing host; a binding requests access and grants none, and limits remain host policy.

## Document capture v1

SDK 0.32.0 exports `PluginDocumentCaptureServiceV1`, `PluginCapturedDocumentV1` and request and result validators. See [host responsibilities and reference](../../docs/plugin-document-capture-v1.md). A binding requests access and grants none; the host fetches under tenant Web Access policy, and plugins never open the connection themselves.

## Workspace signed-in identity and sign-out v1

SDK 0.40.0 adds the frontend capabilities `actor.email.read` (`context.actor.email`) and `session.end` (`context.session.signOut()`), exported as `WORKSPACE_ACTOR_EMAIL_CAPABILITY` and `WORKSPACE_SESSION_END_CAPABILITY` with the `OpsRabbitWorkspaceSessionV1` type. Both require `minimumOpsRabbitVersion` 0.13.0 (`WORKSPACE_SESSION_IDENTITY_MINIMUM_OPSRABBIT_VERSION`). The host owns sign-out; call it from a user gesture after confirmation. See [workspace signed-in identity and sign-out v1](../../docs/workspace-session-identity-v1.md).

## Tenant provisioning v1

SDK 0.37.0 exports `PluginTenantProvisioningServiceV1`, the request, result, tenant and logo types, `validate*V1`/`parse*V1` functions, the open error codes, the `tenant-provisioning-request-schema` and `tenant-provisioning-result-schema` JSON Schemas, and `createTestTenantProvisioningService` from `./testing`. A native workspace that requests `tenant.provisioning.manage` receives `context.tenantProvisioning` on a supporting host (0.12.0 or later). The host owns tenants, users, credentials, sign-in and branding. See [host responsibilities](../../docs/tenant-provisioning-v1.md).

## Chat turn records v1

SDK 0.33.0 exports `PluginChatTurnRecordsService`, `ChatTurnRecordV1`, request/result validators, the error statuses, and the `chat-turn-records-request-schema` and `chat-turn-records-result-schema` JSON Schemas for the read-only `chatTurnRecords` broker. Deployment-admin routes of an interaction policy can read the user question and answer feedback for turns they admitted; runtime availability requires an implementing host. See [host responsibilities](../../docs/chat-turn-records-v1.md).

## Channel messaging v1

SDK 0.27.0 exports `ChannelMessagingContextV1`, `ChannelMessagingAdapterV1`, and message input validation/schema. See [host responsibilities and reference](../../docs/channel-messaging-v1.md). Runtime availability requires an implementing host; a saved connection alone grants no messaging authority.

## Inbound lifecycle subscription (next release)

Plugins can declare a versioned tenant-bound Inbound lifecycle handler. The strict event schema, runtime validator and executable reference are described in [the lifecycle contract](../../docs/inbound-lifecycle-v1.md). This contract does not itself implement host event delivery or cross-tenant authorization.

### Resource workspaces (next release)

`PluginWorkspaceNavigation` supports Forms workspaces and standalone `plugin_workspace` specialists. `PluginResourceRecordsService` defines core-authorized SQL paging/counting/grouping and transaction-bound resource registration; `PluginResourceLifecycleDefinitionV1` defines atomic deletion under the shared retention framework. `PluginStructuredEnrichmentService` is optional, tenant-model-backed and bounded. These declarations require the coordinated supporting host release. See the platform's `docs/resource-workspaces-v1.md` and executable reference; no host-private imports are supported.

SDK/CLI 0.30.0 adds declarative source Inbound business configuration for host-owned registration controls. Core owns the checkbox, grants and delivery; plugins declare bounded localized mapping/enrichment fields and tenant-admin read/write actions. Configuration uses revision/incarnation fences. See [the Inbound registration contract](../../docs/inbound-registration-v1.md).

SDK 0.36.0 adds the optional `feedbackComment` to `chatTurnRecords/v1` records, so an interaction policy's admin route can show the comment a user wrote with their answer feedback. The field is optional and backward compatible; treat a missing comment like `null`. See [host responsibilities](../../docs/chat-turn-records-v1.md).

SDK 0.34.0 adds adapter-only channel messaging references for trusted Teams routing and confirmed sent-message quoting. No new send authority, authentication or content store is granted. See [host responsibilities](../../docs/channel-messaging-v1.md). Runtime use requires coordinated host support.

## Login page capability (next release)

An existing plugin can declare an optional full-page `loginPage` browser entry.
It does not require a separate plugin or expose authenticated workspaces.
The public types, validation, explicit asset inventory and executable reference
are described in [login page v1](../../docs/login-page-v1.md).
Host 0.14.0 support and a coordinated published SDK release are required.

## Plugin-owned login access

SDK 0.42.0 adds the separate `loginAccess` provider and `context.plugin.invoke` login broker. The host authenticates, limits and fences operations and enforces the independent provider on protected interactive requests. Providers own external policy/consent logic. See [login access v1](../../docs/login-access-v1.md).
