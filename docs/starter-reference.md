# Starter and reference plugins

[Documentation index](README.md) · [First plugin](first-plugin.md) · [Recipes](cookbook.md)

Every starter is a complete executable reference implementation bundled with
`@opsrabbit/create-plugin`; no private checkout or network template download is
needed. From a clean directory list the available starters, then follow the [cookbook](cookbook.md).

```bash
npm exec --yes --package=@opsrabbit/create-plugin@0.42.0 -- opsrabbit-plugin examples list --verbose
```

| Starter                       | Capabilities                    | Demonstrates                                                        |
| ----------------------------- | ------------------------------- | ------------------------------------------------------------------- |
| `basic-readonly`              | `tools`                         | Tenant-scoped read operation and structured logging                 |
| `operational-action`          | `actions`                       | Validated input, write permission declaration, actor attribution    |
| `scheduled-tenant-job`        | `scheduledJobs`                 | Tenant-scoped background work and cancellation                      |
| `database-tenant-records`     | named tool and tenant records   | Host-brokered persistence with no SQL client or credentials         |
| `forms-workflow`              | Forms metadata and read tool    | Root/follow-up forms, configured stages, numbering, host boundary   |
| `forms-insights`              | Forms analytics and Insights    | Catalog, templates, editable dashboard, Records drill-through       |
| `service-ingress`             | ingress, database, object store | Scoped tokens, journaled Drizzle migrations, evidence uploads       |
| `knowledge-publisher`         | action and Knowledge write      | Plugin-owned source ingestion and explicit index publication        |
| `knowledge-email-processor`   | pure Knowledge email processor  | Evidence-backed IMAP sectioning and email-candidate post-processing |
| `connection-knowledge-review` | Connection, Forms, Knowledge    | Typed IMAP selection, approval-gated publication, family retrieval  |
| `native-workspace`            | Forms frontend capabilities     | Precompiled browser workspace, Shadow DOM styling, lifecycle ABI    |
| `interaction-policy`          | deployment interaction policy   | Transactional admission, composer status, admin UI, and deletion    |
| `structured-classification`   | action, job, classification     | Bounded governed recommendation with explicit failure outcomes      |
| `agent-run`                   | actions, agent runs             | Bound tenant agent run, completion delivery, run observation        |
| `document-capture`            | action, job, document capture   | Host URL capture with lineage, typed failures, fail-closed absence  |

Each generated repository includes unit tests, coverage enforcement, TypeScript
checks, a pinned GitHub Actions workflow, README, `AGENTS.md`, manifest, and
deterministic package command. The platform CI regenerates all fifteen from the
packed npm candidates, installs them outside the workspace, and runs every
documented quality command before either public package can be released.

## Additional references

The versioned persona host helpers in SDK 0.25.0 are documented in [Persona host helpers v1](persona-host-v1.md) with an executable typed reference. Generated starter ids do not receive this reviewed-provider-only service.

The `basic-readonly` starter demonstrates optional `onUpdate` progress using the
existing tool output format.

The proposed channel approval reference is
`packages/plugin-sdk/reference/channel-approvals.mjs`. It exercises stable external
human attribution and first-writer decision handling against the packed public SDK
in `scripts/verify-channel-approval-consumer.mjs`. It is a supporting-host adapter
reference, not a new generated starter or an arbitrary approval resolver.

The chat turn records reference is
`packages/plugin-sdk/reference/chat-turn-records.mjs`. It shows an `interaction-policy`
deployment-admin route reading question text and answer feedback for turns the plugin admitted,
in bounded batches, degrading to "not available" without the broker or on a read failure. It is
verified against the packed public SDK in `scripts/verify-chat-turn-records-consumer.mjs`. It is a
reference, not a new generated starter: the broker requires a host that implements
[chat turn records v1](chat-turn-records-v1.md).

The tenant provisioning reference is
`packages/plugin-sdk/reference/tenant-provisioning.mjs`. It shows a native workspace that gates
provisioning screens on `getAuthority()`, creates a customer with a stable retry key, holds the
temporary password in a show-once container, and uploads the tenant logo separately with retry. It
is verified against the packed public SDK in `scripts/verify-tenant-provisioning-consumer.mjs`. It
is a reference, not a new generated starter: the broker requires a host that implements
[tenant provisioning v1](tenant-provisioning-v1.md).

The workspace signed-in identity and sign-out reference is
`packages/plugin-sdk/reference/workspace-session-identity.mjs`. It shows a native workspace profile
panel that displays `actor.displayName` and the optional `actor.email`, and a Sign out control that
confirms with the user and then calls `context.session.signOut()`, hiding the control when the host
offers no session service. It is verified against the packed public SDK in
`scripts/verify-workspace-session-identity-consumer.mjs`. It is a reference, not a new generated
starter: the capabilities require a host that implements
[workspace signed-in identity and sign-out v1](workspace-session-identity-v1.md).

The embedded identity assertion reference is
`packages/plugin-sdk/reference/embedded-identity-assertion.mjs`. Its plugin half forwards
`context.embeddedChat.identityAssertion` unchanged over HTTPS to the plugin's own API, and calls
exactly as before when it is absent; its downstream half verifies the ES256 signature and claims
with Node `crypto`. It is verified against the packed public SDK in
`scripts/verify-embedded-identity-assertion-consumer.mjs`. It is a reference, not a new generated
starter: the field needs no manifest declaration and requires a host that implements
[embedded identity assertion v1](embedded-identity-assertion-v1.md).

The `forms-workflow` starter declares `navigation.section: "operations"`.
See [navigation sections](plugin-navigation-sections-v1.md) for all four groups
and the release dependency. Host authorization remains independent of placement.

The [resource workspace reference](../packages/plugin-sdk/reference/resource-workspace.mjs) demonstrates specialist resource registration/query/deletion/enrichment boundaries without adding a generated starter ID. Its clean consumer installs the packed SDK outside this workspace. Read the [host responsibilities](resource-workspaces-v1.md) before implementing a dependent plugin.

## Inbound registration configuration reference

SDK 0.30.0 provides `packages/plugin-sdk/reference/inbound-registration.mjs` alongside the resource-workspace reference. Use it when adding business mapping/profile configuration to host-owned Inbound controls. Core owns enablement and grants; configuration actions preserve enablement and bind immutable configuration using revision and incarnation checks. This is a reference rather than a new generated starter, so the generated-starter inventory is unchanged. The clean resource-workspace consumer executes this reference against the packed SDK.

The adapter-only messaging reference `packages/plugin-sdk/reference/channel-messaging-references.mjs` demonstrates bounded destination routing and confirmed-message lookup. It is verified with the packed SDK and testing harness by `scripts/verify-channel-messaging-consumer.mjs`. This extends the existing messaging reference rather than adding a new starter id. See [channel messaging](channel-messaging-v1.md).

`packages/plugin-sdk/reference/channel-messaging-consumer.ts` compiles outside the workspace against the packed SDK, covering request/result types, optional resolver context and existing adapters. The same consumer script checks a deliberately invalid request fails compilation without using type suppression comments.

## Login capability reference

`packages/plugin-sdk/reference/login-page.mjs` is an executable browser module
to adapt into an existing plugin. No additional starter id or separate plugin
is required. It demonstrates host-discovered authentication methods, ephemeral
password submission, combined/separate unchecked acceptance and disposal.
See [the contract](login-page-v1.md) for host responsibilities and compatibility.

## Plugin-owned login access

SDK 0.42.0 adds the separate `loginAccess` provider and `context.plugin.invoke` login broker. The host authenticates, limits and fences operations and enforces the independent provider on protected interactive requests. Providers own external policy/consent logic. See [login access v1](login-access-v1.md).
