# Before releasing a plugin

[Documentation index](README.md) · [Install and use](install-and-use.md)

## Author

- Replace demonstration data and stub integrations. Document what the plugin reads, writes, sends externally and retains. Define deletion, revocation, legal hold and rollback behavior.
- Verify every requested capability is necessary. Validate untrusted input. Test allowed, denied, wrong-tenant, missing-service and cancellation paths as applicable. Ensure failed operations leave no unintended writes.
- Exercise [the local checks](first-plugin.md#4-build-and-verify) from a clean install with the committed lockfile. Inspect ZIP contents for credentials, generated reports or customer data.
- Confirm manifest and package versions match. For Status Lab at 0.1.0 run `npm run plugin:release -- --tag v0.1.0`. This produces a ZIP, SHA-256 checksum, SPDX inventory and release metadata under `release-assets/`. It does not publish anything.
- Keep the reviewed commit, version, digest, test results and required host version together. For publication read the generated project's release workflow before merging. Never reuse a version for changed bytes.

## Administrator

- Check host support, trust tier, digest from a trusted channel, requested permissions, migration impact, backup and recovery plan before deployment.
- Test with a permitted user and a restricted user in a test tenant. Verify successful calls, safe denials, audit evidence and behavior after disabling. Check expected load with representative data.
- For Forms upgrades, keep stable keys and republish the starter pack. Verify existing records and new submissions.
- Record the previous working release and owner. If checks fail, stop rollout, disable affected access and assess migration compatibility before restoring an approved version.
