# Which versions do I need?

[Documentation index](README.md) · [Troubleshooting](troubleshooting.md)

The tutorial uses published CLI **0.42.0**, SDK **0.42.0** and Node **24.22.1**. In a generated project run `npm ls @opsrabbit/create-plugin @opsrabbit/plugin-sdk` to check the installed versions. The generator requests compatible patch versions. Keep the lockfile to reproduce an install.

| Example                                                             | SDK / CLI used here | Manifest API | Minimum host requirement                                                                                     |
| ------------------------------------------------------------------- | ------------------- | ------------ | ------------------------------------------------------------------------------------------------------------ |
| Status Lab                                                          | 0.42.0              | 1.0          | No explicit minimum in this starter. Requires public tool support and managed installation for the live lab. |
| [Document capture](plugin-document-capture-v1.md)                   | 0.42.0              | 1.0          | 0.10.0                                                                                                       |
| [Workspace identity and sign-out](workspace-session-identity-v1.md) | 0.42.0              | 1.0          | 0.13.0                                                                                                       |
| [Login page](login-page-v1.md)                                      | 0.42.0              | 1.0          | 0.14.0                                                                                                       |
| [Login access](login-access-v1.md)                                  | 0.42.0              | 1.0          | 0.15.0                                                                                                       |

These are selected contract requirements. Confirm the deployment implements the feature and any required entitlement or provider approval. When combining features declare at least the highest required `minimumOpsRabbitVersion`. Never lower it to bypass validation.

The plugin's own version (initially `0.1.0`) identifies your package. `apiVersion` describes the manifest format. Neither tells you which host is deployed. Contract filenames trace feature history. To check what npm currently offers run `npm view @opsrabbit/create-plugin version` and `npm view @opsrabbit/plugin-sdk version` separately.
