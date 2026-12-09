# Login page v1 (proposed host 0.14.0)

`loginPage` is optional on an existing plugin. It can coexist with `frontend`,
`navigation`, tools and actions. It does not require a separate package or permit
anonymous access to those other capabilities.

```json
{
  "minimumOpsRabbitVersion": "0.14.0",
  "loginPage": {
    "schemaVersion": "1",
    "entry": "./dist/login/index.js",
    "styles": ["./dist/login/style.css"],
    "assets": []
  }
}
```

This fragment extends a normal manifest; retain its id, backend main and other
capabilities. Export `mount(target, context)` from the separate browser entry,
using `OpsRabbitLoginModuleV1` and `OpsRabbitLoginContextV1`. Clean up event
listeners in the returned `destroy` method and observe the lifecycle signal.

All login files are explicitly public, regular files under `dist/login/`.
Put supplemental assets/chunks under `dist/login/assets/`; entry and stylesheet
files stay outside that assets subtree. Backend entries and workspace entries/styles must stay
outside the entire login subtree, including case aliases, and use canonical
paths without empty slash segments.
No globs, traversal, maps, remote scripts or authenticated workspace entry imports.
The CLI checks referenced files, limits and exact packaged-path spelling, so a
case-insensitive build filesystem cannot hide a missing path on a Linux host. Bundle dependencies locally; the host
must validate the public dependency graph, asset hashes and trust eligibility.
Keep provider credentials, server code, private configuration and customer data
out of the login bundle. Layout and packaged scripts belong to the plugin.

The host owns method discovery, password verification, provider callbacks,
redirects, session cookies, refresh, revocation, password restrictions and access
checks. Use the broker rather than recreating authentication or storing tokens.
The host never returns tokens. An approved same-origin renderer can nevertheless
read entered passwords and make same-origin requests: it is trusted authentication
code. Shadow DOM and broker method lists are not a security sandbox.

Exactly one deployment renderer is selected independently of tenant enablement.
Activation needs deployment-admin approval of the exact package digest and login
risk. Turning off the login capability leaves other plugin features unchanged;
removing the package restores built-in login. Existing authenticated workspace
approvals do not implicitly approve a public login entry.

Acceptance is per verified interactive user and immutable host policy version.
Display the supplied plain text with `textContent`, not HTML. Acceptance uses a document-id keyed object, so each document has one decision.
The server binds
user/scope and verifies revision and every required document; it persists evidence
and audit atomically. Never accept on behalf of another user or treat checkbox
state before identity verification as recorded acceptance. Policy publication is
separate from renderer activation. Disabling the plugin must not disable policy.

The host must provide plugin-free login and acceptance/password completion,
enforce restrictions on direct APIs and existing sessions, preserve native cookie
headers, and test every supported provider flow. A manifest or SDK alone does not
implement these responsibilities. Hosts below 0.14.0 must reject this declaration.

The API is being implemented; do not deploy a dependent plugin until the public
release and coordinated host are available. See the executable login reference.

The host normalizes errors to `LoginErrorV1.code`; no raw provider messages are
exposed. `acceptance_revision_changed` requires reloading current readiness and
resetting all acceptance controls. `password_login_locked` requires administrator
reset guidance and blocks further password submissions for that email while
allowing another email or a different sign-in method. `acceptance_required` always carries a non-null
policy; other readiness states carry no policy. Public inventory validation takes
only the declared public subset, never the full private package inventory.
