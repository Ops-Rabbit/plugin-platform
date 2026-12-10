# Plugin-owned login access integration

## Scope and finishing criteria

SDK 0.42.0 / host 0.15.0 adds a generic authenticated login-operation broker and independent deployment access provider. Incetna alone owns CMS configuration, policy parsing, recording and withdrawal. Complete contract/schema/runtime validation/reference/tests, host session and gate enforcement, plugin UI and CMS tests, then review and PRs. Do not publish npm or deploy without authorization; consumers require the public SDK release before deployment.

## Design and authority

`loginAccess` declares an explicit bounded operation allowlist. Runtime provides checkAccess and invoke with a dedicated context: verified interactive actor, deployment configuration and resolved secrets, trusted request metadata, abort signal. No browser-selected identity, tenant, secret or plugin ID. Provider selection is an explicit deployment-admin decision, independent of renderer selection/enablement; disabling a selected provider fails closed. Existing host document acceptance remains independent.

Operations are authenticated for all interactive users including viewers and reachable while access is restricted. Host applies 32KiB JSON limit, cookie-origin checks, shared IP limiter, generation fencing and bounded execution. Provider errors carry bounded JSON/status including 409; all unexpected errors are sanitized. Shared interactive authorization checks provider access for existing sessions/direct APIs, with narrow login/signout/password recovery exemptions. No recursive normal plugin action dispatch.

## Lifecycle and performance

Host persists only provider package selection/digest and generic audit in existing login settings; classify as deployment-admin control plane. Plugin settings remain in existing secret/config stores. CMS remains canonical owner of policy/consent history; plugin does not duplicate user consents locally. Policy bodies may be fetched without caching (permitted <=300sec); acceptance decisions are not cached, so withdrawal and policy changes apply to subsequent requests. Fixed bounded requests/timeouts and response limits; no long-lived module caches across tenants. No new retention scheduler or evidence store. Selection updates audit atomically. Existing account/tenant deletion does not imply deletion of CMS records: disclose upstream lifecycle. No production/CMS writes in tests.

## Migration, rollout, rollback

Add nullable access-provider selection to host login settings. Upgrade preserves current installations (no gate until explicit selection). Selected provider survives renderer disable/removal and fails closed when unavailable. Explicit audited admin deactivation is the recovery/rollback path; never silently bypass. Publish SDK before using the pinned dependency in deployed consumers. Match branches across repositories.

## Verification

Contract/schema parity, undeclared operations, registration parity, packed consumers, session identity and viewer access, cross-provider/generation rejection, missing authentication, spoofed identity/policy, 32KiB/rate/CSRF/timeout, CMS409 re-prompt, partial multi-policy failure, optional refusal and withdrawal, direct API gate, active policy change and error failure-closed. Render desktop/mobile and exercise keyboard/loading/errors. Local check/build/package/coverage; pinned Semgrep, autoreview and independent reviews before PR. No paid CI triggered.

## Prior art

Review official Codex authentication source for host-owned identity and token isolation, and applied-ai-consulting/claude-code for applicable extension/security patterns; record exact inspected paths and reject client-held server secrets.

## Status

Implementation in progress.

Prior art inspected: local openai/codex `codex-rs/login/src/server.rs` (host callback/session ownership and credential isolation adopted; OAuth callback server architecture not copied). GitHub applied-ai-consulting/claude-code `README.md` at develop was fetched through the authenticated Contents API; it contains only a title and provides no applicable implementation pattern, so none is imported.

Independent review corrected old-renderer compatibility: loginAccess requires a co-packaged loginPage with accessProvider:self. While selected, the access provider's renderer is used independently of ordinary renderer selection. Existing 0.41 renderers are never asked to interpret arbitrary provider operations or plugin_access_required. Clearing ordinary renderer settings cannot clear or replace provider authority.
