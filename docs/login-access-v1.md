# Plugin-owned login access v1 (SDK 0.42.0, host 0.15.0)

A plugin may declare a deployment-scoped `loginAccess` provider independently of
ordinary renderer selection and tenant workspace. The package must include its compatible login renderer with `loginPage.accessProvider: "self"`. The host uses that renderer while this provider is selected, so older or unrelated renderers never receive an unsupported readiness state. This does not grant ordinary
plugin actions, tools, tenant data, administration or anonymous API access.

```json
{
  "minimumOpsRabbitVersion": "0.15.0",
  "loginPage": {
    "schemaVersion": "1",
    "entry": "./dist/login/index.js",
    "styles": [],
    "assets": [],
    "accessProvider": "self"
  },
  "loginAccess": {
    "schemaVersion": "1",
    "operations": ["policy", "preferences", "record", "withdraw"]
  }
}
```

Register `loginAccess.checkAccess(context)` and
`loginAccess.invoke(operation, input, context)` in the normal backend entry.
The dedicated `PluginLoginAccessContextV1` contains a verified interactive user
ID, deployment settings including resolved secrets, cancellation signal, and
trusted transport metadata (null when there is no request). No identity, scope,
credentials, tokens, settings or arbitrary plugin IDs come from browser input.
The provider owns validation, external integration, consent state, version
semantics and its data lifecycle. Never return credentials or upstream sync tokens.

`checkAccess` returns only `{ allowed: boolean }`. `invoke` returns bounded JSON
with an explicit supported status. The JSON body is limited to 524288 UTF-8 bytes after serialization and maximum nesting depth 24; these additional runtime limits are not expressed in the JSON Schema. 409 is preserved for policy re-fetch and
re-prompt. The public renderer uses optional `context.plugin.invoke`, limited to
manifest operations. It must handle missing brokers, cancel on lifecycle cleanup,
render notice text safely and wait for backend confirmation before continuing.
`plugin_access_required` extends login readiness; it carries no native policy.

The host separately selects and approves the exact provider package/digest.
Renderer deactivation, tenant enablement, ordinary UI navigation and previous
session success must not bypass the selected gate. Missing/disabled/replaced
providers and failed/timed-out/invalid checks deny access. The host checks existing
interactive sessions and direct protected APIs. Provider operation endpoints are
narrow exceptions reachable before access is granted; password-restricted,
anonymous, service and embedded identities cannot invoke them.

The host must enforce session authentication, origin/CSRF policy, trusted IP
resolution, 32 KiB JSON input limit, shared per-IP rate limiting, cancellation,
bounded deadlines/output, declared-operation and approved-generation checks.
It must not dispatch through ordinary tenant/workspace actions. A deployment admin
has an authenticated, audited recovery path to explicitly change/deactivate the
provider; renderer removal alone must never do so. No browser token storage.

Policy/configuration and provider generation changes must be fenced at invocation
completion. Authorization decisions must not be cached across requests. Bounded
policy-content caches are provider-owned, correctly scoped, and cannot make a
withdrawal ineffective. External calls must not be made under unnecessary actor
locks or tenant-resource transactions. Hosts must document measured latency and
provider availability dependencies.

See `packages/plugin-sdk/reference/login-access.mjs` for an executable example.
This contract does not implement any particular CMS and does not authorize
publication/deployment. Consumers need the published SDK and coordinated host.

A provider may set `trustedProxyNetworksSetting` to the key of a declared
`string_list` deployment setting. Only matching socket peers may supply one
validated, overwritten `X-Real-IP`. An empty list ignores forwarded IP headers.
Manifest validators validate the setting key syntax; the host must resolve the
reference to a declared `string_list` setting and fail closed otherwise.
The host must validate CIDRs and keep network configuration out of public
descriptors. This is generic transport security, not integration configuration.

Bind renderer operations to provider package and configuration generation before
dispatch and again at completion. Resource transactions must not acquire nested
application-pool connections or execute external checks. A host may reuse a
preflight result only within the same active request and generation, with live
selection/configuration checks on the transaction's executor. Never retain such
authorization across requests; transactional calls without a valid preflight
must fail closed.

Native workspaces can reopen the selected provider through the public navigation
broker at `/login?preferences=1`. The host must still enforce live access checks.
