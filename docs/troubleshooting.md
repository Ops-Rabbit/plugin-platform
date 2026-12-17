# Fix a failed step

[Documentation index](README.md) · [First plugin](first-plugin.md) · [Installation](install-and-use.md)

Start with the first failed command. Save edits and check that your terminal is in the folder containing the generated `package.json`.

| Symptom                                             | Recovery and proof                                                                                                                                                      |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node` or `npm` cannot be found, or engine warning  | Repeat [setup](start-here.md), reopen the terminal and verify both versions.                                                                                            |
| `Unknown command: status-lab`                       | The CLI needs the explicit `create` command. Copy the complete first line of the [tutorial](first-plugin.md).                                                           |
| `Target already exists`                             | Open the existing project if it is yours, or start in an empty parent folder. Do not overwrite work.                                                                    |
| `Unknown starter`                                   | Check the exact [starter ID](starter-reference.md). Use lowercase and hyphens.                                                                                          |
| Module missing or local CLI unavailable             | Run `npm install` in the generated folder. Check registry access and retry `npm run check`.                                                                             |
| Progress test fails or named export missing         | Preserve both exports and the optional callback. Compare [original source](../packages/create-plugin/assets/starters/basic-readonly/src/index.ts.tmpl) with your edits. |
| `Build output does not exist` or edits seem ignored | `npm run check` checks types only. Run `npm run build` then `npm run plugin:check`. Confirm `main` exists.                                                              |
| Registration mismatch                               | Compare IDs, permissions, audience and risk in both files. Restore the intended declaration and rebuild. Do not widen permissions to silence errors.                    |
| ZIP rejected                                        | Check the digest, host minimum, inventory and license. Use the generated ZIP. Fix the cause and release changed bytes under a new version.                              |
| Approved but missing                                | Check active deployment, selected tenant and effective enablement. Review load errors before saving the agent again.                                                    |
| Agent answers without a call                        | Reopen its saved tools in the correct tenant, check user access and start a fresh chat. Verify the activity record.                                                     |
| Missing broker or permission denied                 | Check declaration, host support and resource grants with the administrator. Verify a permitted request and a denial in a test tenant.                                   |
| No menu entry                                       | Status Lab has none. For Forms, check publication and [feature-specific diagnostics](user-guide.md#troubleshooting-checklist).                                          |

Still stuck? Report the failed step, package and host versions, error code and a sanitized excerpt. Remove credentials, tenant details and customer content.
