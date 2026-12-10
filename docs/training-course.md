# Building Governed OpsRabbit Plugins

## Signed-in identity and sign-out (SDK 0.40.0)

A workspace can show who is signed in and offer Sign out without building authentication. Request `actor.email.read` to receive the user's own email as `context.actor.email`, and `session.end` to receive `context.session.signOut()`. Set `minimumOpsRabbitVersion` to 0.13.0. Treat absent members as "not available" and hide the control. Call `signOut()` only from a click, after `context.confirmation.confirm`, and keep the button disabled while the host navigates to its login page. Display the email, but never store, log or send it anywhere; never call authentication endpoints or clear cookies yourself. See [workspace signed-in identity and sign-out v1](workspace-session-identity-v1.md).

## Embedded identity assertion (SDK 0.38.0)

`context.embeddedChat.identityAssertion` is an optional host-signed ES256 compact JWS asserting that an Embedded Chat tool call runs for the verified `externalUserId` of `widgetId` in the tenant. The host mints one per Embedded Chat tool call, valid for 60 seconds, only when an admin lists the plugin in the widget's identity assertion setting; otherwise, and on older hosts, it is absent, and there is no manifest capability or host version gate. When your tool calls its own downstream API, forward the assertion unchanged over HTTPS so the API can verify the end user against the tenant's public JWKS. Never log, persist, return, or display it, and never send it anywhere else. Test both cases with `createTestContext({ embeddedChat: { widgetId, externalUserId, identityAssertion } })`, and walk through the [executable reference](../packages/plugin-sdk/reference/embedded-identity-assertion.mjs), whose downstream half applies the verification checklist in [embedded identity assertion v1](embedded-identity-assertion-v1.md).

## Tenant provisioning (SDK 0.37.0)

A plugin that sells to many customers can onboard them from its own workspace without building
user management. Declare `capabilities.tenantProvisioning: { schemaVersion: "1", logo: true }`,
request `tenant.provisioning.manage` in the native frontend, keep `navigation.adminOnly` off, and
set `minimumOpsRabbitVersion` to 0.12.0. The same workspace serves two audiences: call
`context.tenantProvisioning.getAuthority()` and show provisioning screens only to deployment
admins; everyone else gets the customer experience, because new tenants open on this workspace
full screen. `createCustomer` creates the tenant, its first admin, admin access and your plugin's
enablement in one host transaction. Generate one `requestId` per submitted form and reuse it for
retries; a replay never returns a second password, and a lost password is recovered only with
`resetAdminCredential`. Show the temporary password once and drop it: never store, log, send, or
audit it. Upload the logo as a separate call that can be retried. Walk through the
[executable reference](../packages/plugin-sdk/reference/tenant-provisioning.mjs) and test with
`createTestTenantProvisioningService`, including the `snapshot()` check that no credential is
retained. See [tenant provisioning v1](tenant-provisioning-v1.md).

## Chat turn records (SDK 0.33.0)

An interaction policy that charges or limits chat turns often needs to show administrators what
was asked. Declare `capabilities.chatTurnRecords: { schemaVersion: "1", read: true }` next to
`chatTurnAdmission`, keep the turn ids your admission already receives, and read the question,
answer feedback, and optional feedback comment (SDK 0.36.0; treat a missing `feedbackComment`
like `null`) on demand with `context.chatTurnRecords.getTurns({ turnIds })` from a
`requiredRole: "admin"` workspace route. The host returns only turns your plugin admitted,
audits every successful read, and limits each route invocation to four calls of up to 25 ids. Walk through
the [executable reference](../packages/plugin-sdk/reference/chat-turn-records.mjs) and its tests:
batch ids, check results with `validateChatTurnRecordsResult`, and show "not available" when the
broker is missing or a read fails. Never store, log, or audit the returned text. See
[chat turn records v1](chat-turn-records-v1.md).

## Document capture (SDK 0.32.0)

Generate `document-capture`. Declare `capabilities.documentCapture` with `sources: ["url"]` and bind `external` actions or scheduled jobs; the host fetches the URL under tenant Web Access policy and returns canonical text with requested and final URL, hashes and extractor version. Never fetch evidence URLs from plugin code. Handle `{ ok: false }` results, treat unknown error codes as generic failures, and check that `context.documentCapture` is present before use. Captured text is untrusted content: decide its retention and lineage before storing it, and keep it out of logs. Test unbound invocations, failure mapping and cancellation with `createAuthorizedTestContext`. See [the contract](plugin-document-capture-v1.md).

## Agent runs (SDK 0.31.0)

Generate `agent-run`. A binding in `capabilities.agentRuns` names the agent setting, the start/get/cancel actions and the completion handler; it declares no limits because size, deadline and capacity are host policy. Start a run with exactly one of `instructions` or `presetId`, JSON `inputs` and an optional `outputSchema`. Treat agent output as untrusted and validate it with `matchesPluginAgentRunOutputSchema`. Completion delivery is at most once, so keep handlers idempotent by `runId` and read the canonical result through the get action. Test that unbound actions get no broker and that observation closes on workspace cleanup. See [the contract](plugin-agent-runs-v1.md).

## Persona host helpers (SDK 0.25.0)

The reviewed Data Insight SQL provider declares `capabilities.personaHost: { schemaVersion: "1" }` and checks `context.host` before calling any helper. Group listing returns only active tenant groups; user listing and dashboard materialization require a current signed-in tenant admin at the host. Walk through the [typed executable reference](../packages/plugin-sdk/test/fixtures/persona-host-reference.ts) and its missing-capability/group tests. A manifest declaration never grants authority, and this optional service is unavailable to ordinary generated starter ids. The host owns policy audit, rollback, revocation, and dashboard deletion. Use the published SDK and a compatible host release; a local type extension is not a public plugin contract.

## Tool execution progress (SDK 0.24.0)

Tool handlers may accept an optional third `onUpdate` argument. Emit
`onUpdate?.('Checking available case data')` during work, then return the usual
final result. Partial output uses the existing `PluginToolOutput` contract.
The `basic-readonly` starter tests both callback-present and callback-absent
execution. Updates stop on completion, failure or cancellation; normal approval,
authorization and output policies remain in force. Keep honoring `context.signal`.
See [the contract and host responsibilities](plugin-contract-v0.24.md).

## Channel messaging capability

For thread follow-ups (SDK 0.27.0), check `supportsThreadReplies === true`,
pass the root `threadId` returned by the first send with the same destination,
and retain that root across subsequent replies. Unsupported hosts/adapters must
fail closed; never omit the requested root and accidentally post a new message.
The host applies existing actor/channel/agent permissions and audit to replies.

The SDK 0.27.0 [channel messaging v1 contract](channel-messaging-v1.md) adds a
host-bound broker for starting messages through an existing channel connection.
Study the reference and schema-parity tests. Authentication reuse does not confer
agent authority: the host must separately check runtime identity, tenant,
allowlists and live resource permissions. Never accept tokens or acting-agent
overrides in tool arguments, and never retry an ambiguous post automatically.
Runtime availability requires a compatible host that supplies the optional broker.

## Channel approval capability

The [channel approval contract](plugin-contract-v0.23.md) adds an optional
instance-scoped host capability. Channel adapters authenticate the provider
interaction and verify an active human with current conversation access. The host
checks tenant, installation, inbound, thread/turn and current service-principal
authority, then atomically stores decision and external actor audit before resume.
Stable workspace/user IDs identify the approver; mutable display names are only
supplementary evidence. Offer one-time approve/reject, never a saved policy rule.

Exercise `packages/plugin-sdk/reference/channel-approvals.mjs` through the packed
outside-workspace consumer check. Discuss why a remote post can succeed despite
a lost response, and why an acknowledged decision cannot be reversed by a failed
Slack display update. Do not import host internals, create an unclassified plugin
store or use a system-actor bypass when a host lacks the capability. Package
release and supporting-host implementation are prerequisites for using it live.
For parent deletion, stage a minimal host-owned cleanup tombstone atomically,
fence old delivery work and remove both the card and decision receipt. The separate
cleanup lease reports removal or definitive absence; provider/access errors retain
observable failed work. The consumer reference uses stubs and is not evidence of
a host's actual authorization, atomic audit or concurrent lifecycle implementation.

An instructor-ready, source-backed course for `@opsrabbit/plugin-sdk` 0.25.0
and `@opsrabbit/create-plugin` 0.25.0.

## Course promise

By the end of this course, a learner can generate, extend, test, validate, and
package an OpsRabbit plugin without relying on private host code. The learner
will understand the most important design rule in the platform:

> A plugin declares and registers behavior; the OpsRabbit host authorizes,
> isolates, persists, audits, and executes it.

The capstone combines Forms, workflow, analytics, actions, authenticated
ingress, object evidence, plugin-owned storage, and background work while
keeping those responsibilities separate.

## Audience and prerequisites

This course is for TypeScript developers and solution engineers who can read
`async` functions, JSON, and Vitest tests. Learners need:

- Node 24.22.1 (patched for the October 2026 Node.js security release), selected from the repository `.nvmrc` with `nvm use`;
- npm for generated plugin repositories;
- familiarity with tenant-scoped SaaS concepts;
- an OpsRabbit deployment only for the optional installation lab.

The repository itself uses pnpm 12.14.0. Generated plugins use npm and are
deliberately verified outside the platform workspace.

## Format

Recommended delivery is two days or four half-day sessions.

| Module | Topic                         | Suggested time | Deliverable                              |
| ------ | ----------------------------- | -------------: | ---------------------------------------- |
| 1      | Platform and trust boundary   |         45 min | capability/authority map                 |
| 2      | Generate and inspect a plugin |         60 min | packaged read-only plugin                |
| 3      | Manifest and runtime parity   |         75 min | action with negative parity test         |
| 4      | Bounded host brokers          |         75 min | tenant record or scheduled-job lab       |
| 5      | Forms and workflows           |        120 min | published starter-pack design            |
| 6      | Insights                      |         90 min | validated catalog and dashboard template |
| 7      | Governed service plugins      |        120 min | authenticated ingress and evidence flow  |
| 8      | Packaging and release         |         45 min | deterministic release inventory          |
| 9      | Capstone                      |      4–8 hours | Field Inspection Hub                     |

## Source map and version policy

This material is based on the current public implementation, not the README
alone:

- `packages/plugin-sdk/src/contracts/`: TypeScript authoring contracts;
- `packages/plugin-sdk/src/validation/`: runtime and cross-reference checks;
- `packages/plugin-sdk/schemas/`: published JSON Schemas;
- `packages/plugin-sdk/src/testing/`: test context and parity assertions;
- `packages/create-plugin/assets/starters/`: fifteen executable references;
- `packages/create-plugin/src/constants.ts`: authoritative CLI starter list;
- `scripts/verify-generated-starters.mjs`: isolated consumer verification;
- `docs/plugin-contract-v0.2.md` through `v0.18.md`: capability history and host
  compatibility expectations, including the v0.16 generic Connection and
  Knowledge review boundary, v0.17 native workspace action broker, and v0.18
  governed structured-classification broker.

The contract-history documents explain why features exist. Current SDK types,
validators, schemas, generated starters, and tests decide the syntax taught
here. The public SDK and create-plugin CLI are version 0.25.0, and the manifest `apiVersion` is
`1.0`; those are separate version axes.

---

## Module 1: Model the trust boundary

### Learning objectives

Learners can distinguish a declaration from authority and classify state by
its correct owner.

### Core model

`opsrabbit.plugin.json` is the authoritative static declaration. The compiled
ESM entrypoint registers matching runtime behavior. Neither grants access.

| Plugin declares or supplies                         | Host continues to own                                    |
| --------------------------------------------------- | -------------------------------------------------------- |
| identity, version, entrypoint, minimum host version | installation and compatibility decision                  |
| requested tools, actions, routes, jobs, and brokers | tenant enablement, role/grant checks, invocation         |
| required entitlement keys                           | entitlement catalog and active license state             |
| settings metadata                                   | configured values and secret handling                    |
| Forms starter-pack assets                           | validation, publication, persistence, numbering, history |
| workflow placement and executable action metadata   | transition concurrency, authorization, audit             |
| analytics catalog and immutable dashboard templates | caller-scoped queries, saved dashboards, grants          |
| ingress paths, methods, scopes, and request limits  | token hashes, revocation, tenant binding, dispatch       |
| plugin-schema migrations                            | review, schema confinement, database credentials         |
| object-store access request                         | short-lived URLs, namespace checks, object authorization |

The runtime receives opaque `tenantId` and actor identifiers plus bounded
brokers. It does not receive host sessions, internal services, database
credentials, or object-store credentials.

### Exercise: boundary review

For each proposal, mark it **plugin**, **host**, or **reject**:

1. Add a stable Form field key: plugin.
2. Decide whether an operator may read record 123: host.
3. Put a cloud access key in a plugin setting: reject.
4. Declare `configured_forms` as required: plugin.
5. Treat that declaration as a granted license: reject.
6. Return bounded semantic-query metadata: plugin.
7. Return raw SQL to an agent: reject.

Completion criterion: the learner can explain why hiding navigation is not an
authorization control.

---

## Module 2: Generate, run, and package the smallest plugin

### Learning objectives

Learners can choose a starter, locate the manifest/runtime pair, run quality
commands, and produce a reviewable ZIP.

### Discover the executable references

```bash
npx opsrabbit-plugin examples list --verbose
```

The fifteen current starter ids are:

- `basic-readonly`
- `operational-action`
- `scheduled-tenant-job`
- `database-tenant-records`
- `forms-workflow`
- `forms-insights`
- `service-ingress`
- `knowledge-publisher`
- `knowledge-email-processor`
- `connection-knowledge-review`
- `native-workspace`
- `interaction-policy`
- `structured-classification`
- `agent-run`
- `document-capture`

The `interaction-policy` starter demonstrates a privileged policy boundary.
Admission runs inside a host-owned transaction with a schema-confined database
facade and audit broker; it must not perform network calls or attempt transaction
control. Composer status is advisory, admin routes/actions remain host role-gated,
identity-directory values are presentation-only, and subject deletion removes
identity linkage without corrupting retained domain facts.

### Lab: read-only tenant status

```bash
npm create @opsrabbit/plugin@latest status-lab -- --starter basic-readonly
cd status-lab
npm install
npm run check
npm run test:coverage
npm run build
npm run plugin:check
npm run plugin:pack
```

The generated runtime follows this current SDK shape:

```ts
import { definePlugin, toolResult } from "@opsrabbit/plugin-sdk";

export default definePlugin({
  tools: [
    {
      id: "status-summary",
      description: "Returns a tenant-scoped status summary.",
      risk: "read",
      audience: "all",
      requiredPermission: "read",
      async run(input: { service?: string }, context) {
        const service = input.service ?? "all";
        context.logger.info("status summary requested", {
          tenantId: context.tenantId,
          service,
        });
        return toolResult("Status summary is ready.", {
          tenantId: context.tenantId,
          service,
          status: "unknown",
        });
      },
    },
  ],
});
```

The manifest must declare the same id and security metadata:

```json
{
  "id": "status-lab",
  "name": "Status Lab",
  "version": "0.1.0",
  "description": "Tenant status training plugin",
  "apiVersion": "1.0",
  "main": "./dist/index.js",
  "capabilities": {
    "tools": [
      {
        "id": "status-summary",
        "risk": "read",
        "audience": "all",
        "requiredPermission": "read"
      }
    ]
  }
}
```

`toolResult(text, value)` provides concise agent-visible text and a structured
JSON value. An ordinary JSON return is also valid.

### Optional native next steps

SDK 0.22 adds an optional third `presentation` argument to `toolResult`. It is
for a plugin to request a **named** native next step after a successful read;
it is never a link, browser command, or model instruction.

```ts
return toolResult(
  "Status summary is ready.",
  { service, status: "unknown" },
  {
    clientAction: {
      target: "service_status",
      labelKey: "chat.cta.service_status",
    },
    suggestedFollowUpIds: ["status-details"],
  },
);
```

The SDK accepts only bounded identifiers and at most six unique follow-up ids.
The host independently checks its active surface, configured agent, client
target allowlist, and current user authorization before it emits a native event.
If any check fails, the host ignores the presentation and retains the ordinary
tool result; it must never execute a value from the model or turn it into a URL.
See [Plugin Contract 0.22](./plugin-contract-v0.22.md).

### Checkpoint

Open the generated ZIP and identify its manifest, compiled entrypoint, package
metadata, inventory, and starter assets. Explain why packaging runs the compiled
entrypoint only for trusted source.

---

## Module 3: Manifest schema, runtime registration, and fail-closed parity

### Learning objectives

Learners can add a capability without creating a declaration/registration gap
and can interpret validation failures.

### Three validation layers

1. Published JSON Schema validates the portable wire shape.
2. Runtime validators add duplicate, cross-field, and referenced-asset checks.
3. Registration validation compares compiled behavior to the authoritative
   manifest.

Useful public APIs include:

```ts
import {
  checkApiCompatibility,
  validateDataInsightDashboardTemplateCatalog,
  validateFormStarterPack,
  validateFormsAnalyticsCatalog,
  validateManifest,
  validateRegistration,
} from "@opsrabbit/plugin-sdk";
import {
  assertValidPlugin,
  createTestContext,
} from "@opsrabbit/plugin-sdk/testing";
```

The manifest may declare tools, actions, scheduled jobs, read routes, ingress
routes, widgets, tenant-record collections, a plugin database, an object store,
and Knowledge write access. Registrations exist for the executable sections;
broker declarations request bounded context services and remain optional at
invocation time.

### Lab: controlled action

Generate `operational-action`. Require both `itemId` and `reason`; return the
authorized `context.actor.id`, never an actor id supplied by the request.

Then perform these mutations one at a time and run `npm run plugin:check`:

1. Change the runtime id but not the manifest.
2. Change runtime `risk` from `write` to `read`.
3. Register an undeclared action.
4. Declare an action without registering it.

Each case must fail. Restore parity and add a negative unit test for blank
justification.

### Security discussion

Risk, role, and permission metadata are host-enforced policy inputs. Runtime
input validation still matters, but plugin code must not recreate host role or
tenant authorization.

---

## Module 4: Tenant isolation and bounded brokers

### Learning objectives

Learners can use tenant records, cancellation, logging, and settings without
obtaining infrastructure credentials.

### Runtime context

Every invocation exposes:

```ts
interface PluginInvocationContext {
  readonly tenantId: string;
  readonly actor: PluginActor;
  readonly signal: AbortSignal;
  readonly logger: PluginLogger;
  readonly settings: Readonly<Record<string, JsonValue>>;
  readonly conversationBindings?: Readonly<Record<string, JsonValue>>;
  readonly embeddedChat?: Readonly<{
    widgetId: string;
    externalUserId: string;
    identityAssertion?: string;
  }>;
  readonly tenantRecords?: TenantRecordStore;
  readonly database?: PluginDatabase;
  readonly objectStore?: PluginObjectStore;
  readonly knowledge?: PluginKnowledgeService;
  readonly forms?: PluginFormsService;
  readonly structuredClassification?: PluginStructuredClassificationService;
}
```

Optional brokers must be checked and code must fail closed when one is absent.

For chat tool invocations, `conversationBindings` can carry deterministic values selected when an Embedded Chat conversation starts, such as a workspace id. They bypass model argument copying but remain untrusted browser-supplied data. `embeddedChat` is different: it contains the external user and widget identity verified from the signed token. A plugin must validate each requested binding against that verified identity, `tenantId`, and its own authorization source before using it to select customer data. Bindings are absent on other invocation surfaces and must never contain secrets.

The optional `embeddedChat.identityAssertion` is covered in [Embedded identity assertion (SDK 0.38.0)](#embedded-identity-assertion-sdk-0380).

### Lab A: tenant records

Generate `database-tenant-records`. Observe that it declares the `notes`
collection and calls `context.tenantRecords.put(...)`; it does not import a SQL
client or accept credentials. Add tests that:

- assert the declared collection is used;
- assert the current tenant context is preserved;
- reject a missing broker;
- never interpolate an untrusted collection name.

### Lab B: scheduled work

Generate `scheduled-tenant-job`. Ensure `context.signal.aborted` is checked
before work and during long loops. The host owns tenant scheduling, timeouts,
retry limits, overlap prevention, cancellation, and the system actor.

### Lab C: governed structured classification

Generate `structured-classification`. Review the optional broker in both a
declared operator action and scheduled job. Change stable class definitions and
qualification requirements, then test completed, timeout, and unavailable
outcomes. Confirm evidence references are limited to supplied ids and preserve
deterministic qualification or human review before acting on a recommendation.
Also test that a broker deadline resolves `timeout`, while cancellation of the
enclosing invocation rejects with the exact `context.signal.reason` and is not
converted into fallback work.

---

## Module 5: Forms assets and workflows

### Learning objectives

Learners can model versioned product configuration, preserve stable keys, and
keep persistence, transitions, and plugin actions distinct.

### Forms starter-pack shape

A manifest points at a strict asset:

```json
"formStarterPack": {
  "moduleKey": "inspection_operations",
  "path": "./forms/inspection-operations.json"
}
```

The asset has `formatVersion: 1`, a matching `moduleKey`, and one or more
starters. Each starter defines identity, fields, sections, ordinary persistence
actions, and a list configuration.

Field types are `text`, `textarea`, `number`, `date`, `boolean`, `select`, and
`attachment`. Keys use stable lowercase snake case. Sections, list columns,
search/filter fields, option dependencies, and analytics references must name
declared fields.

### Keep three action concepts separate

| Concept                   | Examples                                   | Owner                                           |
| ------------------------- | ------------------------------------------ | ----------------------------------------------- |
| ordinary form persistence | `save_draft`, `submit`                     | Forms host                                      |
| workflow operations       | root creation, follow-up, stage transition | Forms host                                      |
| executable plugin action  | request review, retry upload               | plugin registration invoked through host policy |

An executable Form-placed action receives the wire field `submission_id`. Its
`formPlacement` must match the plugin's module and record type. Availability is
advisory UI metadata backed by the same authoritative host invocation checks.

### Lab: workflow request

Generate `forms-workflow` and identify:

- navigation kind `forms_workspace`;
- optional `navigation.section`: `primary` (default), `operations`, `control`,
  or `platform`; placement is presentation, not an admin-only access rule;
- independent `navigation.adminOnly: true` restricts workspace viewing to active
  tenant administrators; separately declare admin-only control-plane actions;
- matching navigation and starter-pack module keys;
- `rootStarterKey` and JSON `stageModelSetting`;
- optional prefix/digit settings for host-owned numbering;
- a placed executable action using `context.forms`;
- a separate analytics-catalog read route.

Add a required `site_code` field and include it in the list. Keep all existing
keys stable. Validate the asset, then document: **tenant administrators must
republish the starter pack after upgrading**.

Republishing refreshes starter-backed definitions while preserving definition
ids, form keys, title/description customizations, submissions, and historical
schema snapshots. Plugin code must not issue SQL updates against ordinary Forms
definitions.

### Native Forms workspace boundary

Use the `native-workspace` starter when a Forms-backed module needs a dense,
specialist browser interface that the declarative renderer cannot express. The
plugin ships precompiled JavaScript and CSS; it never ships source for the host
to compile and never imports host-private Svelte modules.

The browser entry exports the public `mount(target, context)` ABI. Bundle Svelte
and every grid, chart, icon, or animation dependency into the plugin output.
Declare every entry, stylesheet, asset glob, SDK version, isolation mode, and
host capability. A native Forms workspace must also declare a starter pack
whose module key matches its navigation; validation fails closed when any of
those three declarations disagree. The host must still check tenant enablement, package
generation, module ownership, role, grants, validation, persistence, audit, and
retention for each request.

When the workspace needs to invoke one of its own declared actions, add
`plugin.actions.invoke` to `frontend.capabilities` and call
`context.pluginActions.invoke(actionId, input?)`. The closed broker has no plugin
or tenant selector: the host binds it to the mounted plugin and current tenant,
then revalidates session role, action declaration, package generation, runtime
lifecycle, and audit before dispatch. Test an undeclared action id and expect a
fail-closed rejection.

Shadow DOM prevents ordinary plugin CSS from leaking into the OpsRabbit shell,
but same-origin JavaScript remains full-trust browser code. Deployment approval
must communicate that risk. A native workspace must clean up subscriptions and
pending work when destroyed and must not durably cache customer data.

### Dynamic values

`optionSource` populates selectable options from a declared plugin read route.
`valueSource` is allowed only for a read-only, non-attachment derived field.
Dependencies are explicit. The host still authorizes the route and validates
submitted or persisted values.

---

## Module 6: Forms analytics and editable Insights

### Learning objectives

Learners can publish discoverable dataset metadata and immutable dashboard
templates without exposing raw SQL or dashboard persistence.

### Manifest wiring

```json
"dataInsight": {
  "catalogRoute": "/analytics-catalog",
  "templatesRoute": "/analytics-templates",
  "pluginQueryAction": "run_insights_query",
  "workspace": {
    "enabledSetting": "insights_enabled",
    "placement": "tab",
    "defaultTemplateId": "inspection-overview",
    "defaultTab": "records",
    "allowUserDefault": true
  }
}
```

Both paths must be declared read routes. A workspace requires Forms navigation;
`enabledSetting` must reference a declared boolean setting; and the default
template id must exist in the returned catalog.

The analytics catalog declares `schema_version: 1`, datasets, dimensions,
measures, and a default time field. Dashboard queries refer to dataset ids and
contain bounded `semantic_query` JSON. Widgets may be `metric`, `table`, `text`,
`bar`, `line`, `area`, `pie`, `donut`, or `scatter`.

Use `presentation.show_date_range: true` when the dashboard needs From and To
controls. Every referenced dataset must declare a timestamp
`default_time_field`, and every template query must use at most 10 saved filters
so Core can add the two range bounds without exceeding the Forms limit.

When a business plugin needs a managed access policy, declare a stable
`authorization.policy_key`, optional plugin-owned `label` and `description`, and
namespaced stable `authorization.references` on
the template. The declaration is not a grant. Core maps it to a host-owned group
and dashboard policy, revalidates the current actor, and supplies the bounded
`context.dataInsightAuthorization` attestation only for an authorized dashboard,
dashboard-chat, or governed resource-action invocation. Plugin execution must
check both the attested reference and its own catalog; presentation text and conversation
bindings are never authorization inputs.

A template query may instead declare `plugin_query.saved_query_id` and an
optional datasource id. The route-owning plugin is implicit, and the manifest
must name one viewer/read `pluginQueryAction`. When the template is governed,
the saved-query id must also appear in
`authorization.references.saved_queries`. The plugin action must reject both a
missing or mismatched host attestation and an unknown or disabled catalog id.

A read-only Forms action may declare
`dataInsightAuthorization: { namespace, inputField }`. Core extracts that one
top-level scalar input, checks it against the active policy namespace, and
supplies the attestation to the action. This mapping is unavailable to write,
destructive, deployment-admin, or non-Forms actions.

### Lab: records overview

Generate `forms-insights` and add:

1. a numeric `duration_minutes` Form field;
2. a corresponding numeric analytics dimension;
3. an average-duration measure;
4. a saved-query template referencing the dataset;
5. a metric widget referencing that query;
6. positive validator tests;
7. negative tests for an unknown dataset and dangling widget query key.
8. an authorization policy key and stable metric/report reference namespaces;
9. a negative `validateDataInsightAuthorizationContext` test for an unlisted reference.

The host validates published Forms references, applies caller grants, executes
queries, and materializes templates into normal saved queries and editable
dashboards. “View records” is a caller-scoped deep link, not a grant. Agents use
the host's generic Data Insight tools; plugins must not add raw-SQL tools.

---

## Module 7: Authenticated ingress, database state, and evidence

### Learning objectives

Learners can implement internal JSON ingress and direct evidence upload without
turning the plugin into an authentication or storage service.

### Ingress contract

```json
{
  "path": "/events",
  "methods": ["POST"],
  "auth": "api_token",
  "requiredScopes": ["events.write"],
  "maxRequestBytes": 65536
}
```

The host exposes it below
`/api/plugins/{pluginId}/ingress/{declaredPath}`. Only `POST`, `PUT`, `PATCH`,
and `DELETE` are supported. Runtime path, methods, auth, and scopes must match
the manifest. The host verifies token hash, tenant, plugin, subject, scopes,
method, size, enablement, entitlements, and revocation before dispatch.

Ingress is for bounded JSON events, not video or image proxying.

### Plugin-owned relational state

`capabilities.database.mode` may request `plugin_schema`; the top-level
`database.migrationsPath` points to ordered reviewed SQL migrations. Migration
metadata and journal entries must match the packaged SQL files. Every tenant
business row carries `tenant_id`, and every query filters by the invocation
tenant even though the host also confines the schema.

### Evidence flow

1. Ingress handler asks `context.objectStore.createUpload(...)` for a short-lived
   direct-upload instruction.
2. Agent uploads binary data directly to governed object storage.
3. Agent sends the opaque object id and metadata through JSON ingress.
4. Plugin can use `context.forms.attachObject(...)` for a declared attachment
   field.
5. Host checks tenant/plugin namespace, object state, and record access.

### Lab: service ingress

Generate `service-ingress`. Add tests for:

- non-object request rejection;
- missing database and object-store brokers;
- tenant id in every database write;
- idempotent event persistence;
- short-lived upload instructions;
- declared scope and runtime registration parity.

Never pass database or long-lived object-store credentials to an edge agent.

---

## Module 8: Test, package, and release

### Learning objectives

Learners can distinguish unit, contract, packaging, and clean-consumer gates.

### Required local sequence

```bash
npm run check
npm run test:coverage
npm run build
npm run plugin:check
npm run plugin:pack
```

`plugin:check` loads trusted compiled code and compares it with the manifest.
`plugin:pack` creates a deterministic ZIP for quarantine and administrator
review. Upload does not activate the plugin.

For an immutable release:

```bash
npm run plugin:release -- --tag v1.2.3
```

The package and manifest versions must match the exact tag. Release output
includes ZIP, SHA-256 checksum, SPDX 2.3 SBOM, and release metadata.

### Platform-maintainer gate

When changing this repository, use the pinned Node version, run suites
sequentially, execute `pnpm quality`, and verify every generated starter as an
outside-workspace consumer. If adding a starter, update both
`packages/create-plugin/src/constants.ts` and
`scripts/verify-generated-starters.mjs`; their parity test must continue to
fail on divergence.

---

# Capstone: Field Inspection Hub

## Scenario

A manufacturer needs tenant-scoped inspection records. Operators start and
review inspections in a Forms workspace. A device sends measurement events,
uploads evidence directly, and associates evidence with the correct inspection.
Reviewers request external review through a governed action. Managers use an
editable Insights dashboard. A scheduled job cleans expired technical journal
entries. No plugin or device receives host database, authentication, or cloud
storage credentials.

## Starting point

```bash
npm create @opsrabbit/plugin@latest field-inspection-hub -- --starter forms-insights
cd field-inspection-hub
npm install
```

Use the generated `forms-insights` implementation as the executable baseline.
Consult `forms-workflow` for workflow/action patterns and `service-ingress` for
ingress, migration, and object-store patterns. Copy concepts deliberately;
preserve the generated build, test, CI, and release machinery.

## Required public contract

### Identity and compatibility

- plugin id: `field-inspection-hub`;
- manifest API: `1.0`;
- minimum OpsRabbit version: at least `0.3.0`;
- entitlements: `configured_forms` and `data_insight`;
- module key: `field_inspections`;
- Forms navigation path: `/apps/field-inspections`.

### Settings

Declare:

- `menu_title`: string;
- `insights_enabled`: boolean;
- `workflow_stages`: JSON stage model;
- `record_prefix`: string;
- `record_digits`: number bounded from 6 through 12;
- `journal_retention_days`: number bounded from 1 through 365.

### Forms starter pack

Create root starter `inspection` and follow-up starter `inspection_review`.
The root includes stable fields:

- `site_code`: required text, list/search field;
- `device_id`: required select using an authorized option source;
- `inspection_type`: required static select;
- `started_at`: required date/timestamp-compatible analytics field;
- `measurement`: number;
- `result`: select with `pending`, `pass`, and `fail`;
- `external_review_requested`: read-only boolean;
- `evidence`: multiple attachment field.

Ordinary actions remain `save_draft` and `submit`. Workflow stages are `new`,
`review`, and `complete`. The host owns root creation, follow-ups, transitions,
numbering, persistence, concurrency, and audit.

### Runtime behavior

Register:

1. Read route `/device-options` returning bounded `{ value, label }` options.
2. Read route `/analytics-catalog` returning the Forms analytics catalog.
3. Read route `/analytics-templates` returning the dashboard templates.
4. Action `request-external-review`, placed on the `inspection` record for an
   operator, using input `submission_id` and `context.forms.updateSubmission`.
5. `POST /events` ingress requiring `events.write`, limited to 64 KiB.
6. `POST /evidence/uploads` ingress requiring `evidence.write`, limited to 8 KiB.
7. `POST /evidence/attach` ingress requiring `evidence.write`, limited to 16 KiB.
8. Scheduled job `purge-expired-journal` that honors cancellation and uses the
   invocation tenant plus the configured retention period.

Declare plugin-schema database migrations and read/write object-store access.
Runtime registrations must exactly match paths and security metadata.

### Persistence behavior

The event handler must:

- reject non-object input and require `event_id` plus `submission_id`;
- require the database broker;
- write `tenant_id`, opaque token subject, event id, submission id, and bounded
  event JSON;
- be idempotent on tenant plus event id;
- optionally use the Forms broker to update safe inspection values;
- never trust a request tenant id.

The upload handler returns a short-lived direct-upload instruction. The attach
handler accepts only an opaque object id, verifies it with `objectStore.stat`,
and attaches it through `forms.attachObject` to the `evidence` field. It does
not accept binary content.

### Insights behavior

Publish dataset `inspections.records` with dimensions for site, device, type,
result, and started time, plus measures for count and average measurement.
Publish template `inspection-overview` with:

- total-inspections metric;
- results-by-status bar or donut chart;
- inspections-by-site table;
- stable query/widget keys;
- suggested operator questions.

All queries are bounded semantic JSON. No SQL appears in a tool, catalog, or
template.

## Publishing plugin-owned Knowledge

Use the `knowledge-publisher` starter when a trusted plugin needs to contribute
reference content to native OpsRabbit Knowledge. The manifest must declare
`capabilities.knowledge.write: true`, and runtime code must still treat

Use `knowledge-email-processor` when a tenant needs customer-specific semantics for
host-owned IMAP Knowledge. It declares
`capabilities.knowledgeEmailProcessor.schemaVersion: "1"` and registers a pure
processor. It does not directly read or write Knowledge storage. The host supplies
already-authorized bounded evidence, validates that returned source text matches
source offsets, owns embeddings and lifecycle, and may fall back to generic chunks.

Retrieval post-processing receives only the processor's email candidates and may
return an ordering or suppress redundant supplied IDs. It cannot introduce results,
replace evidence, or alter non-email scores. Recommendations and hypotheses must
remain uncertain unless the source explicitly confirms a cause or resolution.
`context.knowledge` as optional because the host may withhold it when the actor,
tenant, plugin state, or invocation surface is not authorized.

The safe batch is explicit: create or reuse one plugin-owned source by stable
key, upsert bounded text documents by stable document keys, and call `publish`
once after the batch. Never accept a tenant id, host source id, database key, or
storage path from request input. The host owns source isolation, extraction,
indexing, audit, retention, and agent assignment; declaring the broker does not
grant search access to any user or agent.

Tests should prove the complete broker call order and fail closed when the
broker is absent. Production actions that publish Knowledge should require an
administrator because Knowledge remains a tenant control-plane resource.

### Governed Connection-to-Knowledge review

Generate `connection-knowledge-review` when a plugin must select an existing
IMAP Connection, invoke a bounded protocol-adapter seam, stage a human review,
and publish a linked Knowledge family. The executable adapter demonstrates the
boundary and normalized page limits; it is not a complete IMAP ingestion
library. `connections.materialize` returns
invocation-scoped values; never persist or log them. Publication remains a
separate administrator action and requires immutable approval provenance and
matching hashes. Revision manifests and delete permission remove obsolete
semantic siblings. Search reranks bounded competing candidates, then
`fetchByMetadata` expands the exact source, `case_id`, and revision family. The
manifest declares Knowledge read, write, and delete separately. The host authorizes Connection use,
Forms transitions, Knowledge access, retention, indexing, and audit.

## Required tests

### Positive tests

- each route returns its documented wire shape;
- analytics and template validators return `{ ok: true, issues: [] }`;
- external review updates the correct submission;
- repeated event ids use idempotent persistence;
- upload preparation returns an opaque object id and `PUT` instruction;
- evidence attachment targets the declared field;
- scheduled cleanup uses the current tenant and setting.

### Negative and fail-closed tests

- missing optional broker produces a clear error;
- missing Knowledge broker prevents source or document publication;
- blank ids and non-object ingress input are rejected;
- aborted scheduled invocation does no work;
- runtime/manifest method, scope, risk, role, and id mismatches fail parity;
- analytics query with an unknown dataset fails;
- widget with an unknown query key fails;
- Form option/value source with an undeclared route fails;
- analytics reference to an undeclared Form field fails;
- migration journal/SQL mismatch fails packaging;
- a request-supplied tenant id is ignored or rejected.

### Packaging and clean-consumer checks

The final submission must pass, sequentially:

```bash
npm run check
npm run test:coverage
npm run build
npm run plugin:check
npm run plugin:pack
```

Extract the ZIP to a fresh temporary directory and verify that all required
runtime files, manifest, migration journal/SQL, and Forms assets are present.
No workspace-only imports or symlinks are allowed.

## Review rubric (100 points)

| Area                       | Points | Full-credit evidence                                             |
| -------------------------- | -----: | ---------------------------------------------------------------- |
| Contract parity            |     20 | schema, manifest, runtime, and references agree                  |
| Trust boundary             |     20 | no credentials/private APIs; host responsibilities preserved     |
| Tenant and input safety    |     15 | tenant from context, bounded validation, broker checks           |
| Forms/workflow correctness |     15 | stable keys and three action concepts remain separate            |
| Insights correctness       |     10 | valid catalogs, stable references, semantic queries only         |
| Evidence/service design    |     10 | scoped ingress and direct governed upload flow                   |
| Tests and packaging        |     10 | positive, negative, parity, asset, and clean-consumer gates pass |

Automatic failure conditions: embedded credentials; raw SQL exposed to agents;
ordinary Forms definitions written directly; trusting a request tenant id;
binary evidence proxied through ingress; or a manifest/runtime security mismatch.

## Instructor acceptance walkthrough

Ask the learner to demonstrate this sequence:

1. Explain the manifest/runtime pair and identify every requested capability.
2. Run all quality and packaging commands.
3. Show a deliberate parity failure, then restore it.
4. Validate the Forms, analytics, and template assets.
5. Invoke action, event, upload, attach, and cancellation tests.
6. Trace tenant identity from context through persistence.
7. Trace evidence without revealing credentials or proxying bytes.
8. Explain what happens when an entitlement is missing.
9. Explain why an admin must republish the starter pack after an upgrade.
10. Inspect the clean ZIP inventory.
11. Explain why Knowledge publication is plugin-owned and does not assign the source to an agent.

## Expected architecture explanation

A successful learner should be able to say:

> The plugin package contributes versioned declarations, Forms configuration,
> catalog metadata, migrations, and matching runtime handlers. The host validates
> and reviews the package, binds every invocation to a tenant and actor, checks
> entitlements and grants, confines database and object access, persists Forms
> and dashboards, and audits execution. Devices receive scoped API tokens and
> short-lived upload instructions—not database or storage credentials.

---

## Further study

- `docs/user-guide.md`: operator and tenant-admin lifecycle;
- `docs/starter-reference.md`: starter selection matrix;
- `docs/plugin-contract-v0.2.md`: authoritative manifest and compatibility;
- `docs/plugin-contract-v0.3.md`: Forms workspace navigation;
- `docs/plugin-contract-v0.4.md`: Forms starter packs;
- `docs/plugin-contract-v0.11.md`: native Forms workspace ABI and trust model;
- `docs/plugin-contract-v0.5.md`: Forms workflows;
- `docs/plugin-contract-v0.6.md`: entitlements and governed services;
- `docs/plugin-contract-v0.7.md`: Forms Insights workspace;
- `docs/plugin-contract-v0.9.md`: plugin-owned Knowledge publication;
- generated starter source and tests: executable source of truth.

## Governed Forms approval tuples

`PluginFormSubmission.governed_approval` is present only for an immutable approval that the host has revalidated immediately before projection to a plugin. The accepted tuples are:

- `action: "approve"`, `fromStageKey: "awaiting_review"`, `toStageKey: "approved"`
- `action: "stage_transition"`, `fromStageKey: "awaiting_review" | "in_review"`, `toStageKey: "approved"`

Every tuple also requires the approval transition type, transition id, reviewer id, approved content hash, approved structured-review hash, and approved content revision. Missing or mismatched fields fail closed and are projected as `null`; plugins must revalidate the tuple and bind publication to the approved revision.

## Inbound lifecycle consumers

For incident-oriented modules, use the declared Inbound lifecycle handler described in [Inbound lifecycle v1](inbound-lifecycle-v1.md). Keep plugin incident persistence separate from host-owned investigation threads. Validate envelopes before handler entry; schema validity is not authority. The host must bind tenant, plugin availability, origin, grants and persistence policy. Consumer mutation and deduplication receipts commit together; preserve per-change revisions and terminal deletion fences. Test duplicate/reordered events, tenant mismatch, cancellation and transaction failure without invoking models. Host delivery and cross-tenant grant contracts are separate prerequisites, not implied by a handler declaration.

## Specialist workspaces and owned resource stores (next release)

Use `plugin_workspace` navigation for a specialist page over dedicated plugin SQL, with the existing shadow-DOM ABI and declared actions. Do not invent a Forms starter or configured-Forms dependency for it. Ordinary configurable records still use Forms. A page does not grant access.

Declare namespaced resource kinds with database/audit capabilities and a matching deletion handler. Record-mode host transactions enforce persistence before plugin SQL; canonical records, host ownership/grant origins and audit commit together. Admin-only configuration transactions can version mappings and bind source Inbounds even when incident persistence is disabled. Bindings retain admitted revisions/incarnations.

Send parameterized candidate SQL through the resource query service. Core must apply current tenant/role/plugin/resource access before paging, counts and groups, including cross-tenant Insights. Scope metadata is not authority. Verify hidden rows never affect aggregates and test revocation. Use the host's standard sharing UI and investigation broker, which separately authorize thread navigation.

Register retention in the shared framework, default to indefinite retention, block unsafe deletion under holds/active work, delete every derived store and audit atomically. Optional enrichment uses the tenant's approved model; identity and grant fields are forbidden. Recheck revision, manual-title and disable/delete races before applying a result.

Read [the normative contract](resource-workspaces-v1.md) and run the executable packed-consumer reference. This lesson describes the next public contract, not proof that a host/incident plugin is implemented or released. The generated starter IDs are unchanged by this contract; a standalone reference demonstrates this additional contract.

## Host-owned Inbound registration (SDK 0.30.0)

Teach the ownership boundary before adding configuration: OpsRabbit owns Inbound screens, enablement, output grants, tenant authorization and delivery/lifecycle enforcement. Plugins declare resource kinds and optional localized business fields, never permission or enablement controls. Use tenant-admin configuration actions, immutable mapping revisions, and both `expectedRevision` and `expectedIncarnationId` when binding configuration. Preserve the host's live enabled state; core rejects attempts to change it through these actions. See [Inbound registration v1](inbound-registration-v1.md) and its executable reference. The packed outside-workspace consumer verifies this ordering as part of `pnpm starters:verify`.

### Distinct navigation icons

Choose an icon from the published SDK icon enum and avoid reusing the icons of other installed navigation items. SDK 0.31.1 adds `siren` for operational incidents. Use it only with a host that renders that key; menu placement and icons never grant workspace access.

## Adapter messaging references (SDK 0.34.0)

Use the optional adapter-only resolver for trusted Teams routing or a confirmed outgoing message needed for a WhatsApp quote. Never expose it as a model tool or use it to enumerate chat history. Validate results against the exact request, handle unavailable/deleted references before sending, and retain the shared approval and live authorization gates. The host owns permission checks, source retention and audit; SDK installation alone does not provide runtime support. See [channel messaging](channel-messaging-v1.md) and the executable `channel-messaging-references.mjs` reference.

The channel messaging reference helper snapshots and freezes requests before asynchronous lookup and returns detached frozen results. Its packed TypeScript consumer verifies optional adapter-context inference and older-adapter compatibility. Count rejected malformed requests toward the four-call budget as well as successful lookups.

Opt into the adapter reference context with `ChannelMessagingAdapterV1<Context, Context & ChannelMessagingReferencesContextV1>`. The send-context parameter defaults to the original Context, preserving generic dispatchers and void-context adapters; no resolver is added to configuration discovery.

## Optional login surface on an existing plugin

A plugin may declare `loginPage` alongside its existing tools and workspace.
See [login page v1](login-page-v1.md) for the separate public browser entry,
explicit asset inventory, host-owned auth broker and required trust approval.
Never expose a backend entry or reuse an authenticated workspace as a public
login module. Acceptance evidence and session refresh remain host-owned.
This capability requires the coordinated SDK release and host 0.14.0; it does
not make an older host compatible.

## Plugin-owned login access

SDK 0.42.0 adds the separate `loginAccess` provider and `context.plugin.invoke` login broker. The host authenticates, limits and fences operations and enforces the independent provider on protected interactive requests. Providers own external policy/consent logic. See [login access v1](login-access-v1.md).
