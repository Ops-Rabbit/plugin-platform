# Install and use Status Lab

[Documentation index](README.md) · [Build the ZIP](first-plugin.md) · [Troubleshooting](troubleshooting.md)

Use a test deployment with managed packages and a configured chat agent. Verify the intended tenant in the top menu. The same installation can serve multiple tenants. Use synthetic data and an approved test model. Model calls may incur costs.

## 1. Review and deploy as deployment administrator

1. Obtain `release/status-lab-0.1.0.zip` from the reviewed build. Record its SHA-256 digest independently, for example with `shasum -a 256 release/status-lab-0.1.0.zip` on macOS or `sha256sum release/status-lab-0.1.0.zip` on Linux.
2. Open **Plugins → Managed plugin packages**. Select the ZIP and choose **Upload and validate**. This stages the package for review. It does not start it.
3. Match the digest, ID, version and file inventory to the build. Expect a single read tool, `status-summary`, with read permission. The warning `runtime_registration_not_executed` is expected. Intake inspects files without running the plugin. Actual registration still needs verification after activation. Investigate any unexpected file, write request, other warning or mismatch before proceeding. **Revalidate** checks the same bytes. Changed packages need a new version.
4. Choose **Customer owned** (`customer_owned`) only if your deployment owner has reviewed the code and accepts responsibility for it. Confirm the review statement and choose **Approve package**. Never relabel third-party code to bypass a restriction.
5. Read the separate execution warning. **Deploy in process** runs trusted code inside the host, with the risks of backend code. Only proceed after explicit acknowledgement on an authorized deployment. Look for **This version is deployed.** in the package details.
6. Return to the main **Plugins** list, check the selected tenant, find **Status Lab**, review settings and enable it there. Check effective availability. Enabling can also raise the global enablement setting. Approval, deployment and tenant enablement are separate.

## 2. Give a test agent the tool

As tenant administrator, open **Agents** in that tenant. Edit a test agent the intended user can access. Under **Plugin and custom tools**, find `status-lab.status-summary` by its description, **Returns a tenant-scoped status summary.** The runtime name can include a generated suffix. Select it, save, then reopen the agent to confirm the selection. The user must still have read access to the chat thread. A deployment administrator may need to check tenant enablement if the tool is missing.

## 3. Use the tool

Open a fresh chat with that agent in the same tenant. Try this prompt.

> Use the Status Lab status-summary tool once with no arguments. Report the tool result without guessing the service health.

The starter does not declare a service input schema for the agent. The local test passes a service directly. Inspect the tool activity. Confirm a successful call for all services (the default) and a result indicating unknown status for the active tenant. Chat may paraphrase. A plausible answer without a tool invocation is insufficient. The optional progress update may disappear quickly. There is no new workspace or status menu.

## 4. Verify boundaries and clean up

In an authorized second test tenant where the plugin is disabled, verify that its tool cannot be selected. Return to the first tenant, remove the tool from your test agent and save. Have the deployment administrator disable the sample for that tenant and verify absence in a fresh agent editor. Avoid changing global settings for other tenants.

For upgrades, coordinate affected tenants, disable the old version everywhere required by the host, review the new immutable ZIP and repeat the checks. Keep the previous trusted release and check data compatibility before rollback. Disabling does not erase data. Use the host's governed removal process for retirement.
