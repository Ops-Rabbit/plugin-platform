# Login capability implementation

The coordinated host design is recorded in the host repository's dedicated
`docs/plans/plugin-login-page-and-consent-2026-12-09.md`. This repository supplies
an optional capability on an existing plugin, not a new plugin category.

Scope: public browser interfaces, strict manifest/acceptance validation,
explicit public asset inventory and limits, schema parity, CLI regular-file
validation, executable reference, clean-consumer and packaging checks, and docs.
Host authentication, provider callbacks, session refresh/revocation, mandatory
acceptance enforcement, evidence retention and recovery remain host-owned.

Finishing criteria: published SDK/CLI coordinated version with quality and
consumer checks, and host consumption through that published package. No
source-path/link dependency counts as host release verification.

Authorization: this contract grants no authority. Host deployment administrators
approve a digest for public login separately from tenant business enablement.
Anonymous users see only the declared public login files. The acceptance request
contains no user/scope selector; the host binds a real interactive session.

Lifecycle: no SDK-owned durable store. Public bundle assets follow managed package
lifecycle. Policy/evidence remains host-owned with account deletion and explicit
hold semantics; the reference must not persist credentials or acceptance flags.

Verification: focused contract, schema, asset, CLI, reference and clean-consumer
checks; full repository quality before release. No paid CI or publication has
been started. SDK/CLI versions align at 0.41.0 under this repository’s release rules. The user has explicitly approved required host dependency updates.
The host still must consume the published coordinated SDK release.

Review/verification progress: initial full quality and all generated consumers
passed. Independent reviews found binary archive corruption, higher-prerelease
schema parity, stale-policy recovery and misleading lockout guidance. Regression
checks reproduced these failures before fixes. Autoreview additionally prompted
structural namespace separation, exact public inventory validation, document-id
keyed acceptance and discriminated readiness. Final verification and review evidence belongs in the release PR; these SDK checks
do not establish host authentication/session compatibility. The reference was
viewed and exercised in a real local browser using synthetic identity and policy
fixtures: unchecked controls blocked completion, and explicit acceptance completed
the flow. The task-owned preview server and browser tab were then closed.

Follow-up independent reviews confirmed fixes for canonical/case-safe private
entry paths and fake-account acceptance isolation, with no remaining actionable
findings in their scopes. Both regressions were observed failing before fixes.

The final portability follow-up rejects reserved-directory case aliases and
checks exact packaged path spelling on case-insensitive build filesystems. A
production CLI regression failed before the fix on macOS and passed afterward.
Both independent reviewers confirmed the fix and reported no further actionable
findings in their respective scopes.

The last executable-reference review also closed workspace stylesheet overlap
and repeated submission for a locked email. Workspace entries/styles cannot use
the public login namespace. A locked email cannot submit another password while
other emails and sign-in methods remain available. Both regressions were
observed failing before fixes.

Cancellation regressions hold password/acceptance promises pending, then abort or
dispose the renderer and prove there are no chained readiness/navigation calls.
They failed before the lifecycle-boundary fix and pass after it.
