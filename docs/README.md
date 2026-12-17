# Plugin documentation index

[Project home](../README.md) · **[Start here](start-here.md)** · [Troubleshooting](troubleshooting.md)

## Learn by doing

| Step | Read                                                                                                      | Outcome                                             |
| ---- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| 1    | [Setup and roles](start-here.md) · [Glossary](glossary.md)                                                | Choose your path and check prerequisites            |
| 2    | [First plugin](first-plugin.md) · [File map](plugin-anatomy.md)                                           | Generate, edit, test, build and call a tool locally |
| 3    | [Install and use](install-and-use.md) · [User guide](user-guide.md)                                       | Review the ZIP, enable it and verify a call in chat |
| 4    | [Architecture](architecture.md) · [Compatibility](compatibility.md)                                       | Understand host responsibilities and version checks |
| 5    | [Cookbook](cookbook.md) · [15 starters](starter-reference.md) · [Course and capstone](training-course.md) | Build a different plugin                            |
| 6    | [Production checklist](production-checklist.md)                                                           | Prepare a reviewed release                          |

## Capability reference

Start with the [SDK](../packages/plugin-sdk/README.md) and [generator](../packages/create-plugin/README.md). Versioned documents include historical designs and host requirements. Check the current SDK and target host before adopting a feature.

| Area                        | Contracts and examples                                                                                                                                                                                                                             |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Foundations                 | [Early contract design](plugin-contract-v0.2.md) · [Service plugins and entitlements](plugin-contract-v0.6.md) · [Resource workspaces](resource-workspaces-v1.md)                                                                                  |
| Tools and agents            | [Progress](plugin-contract-v0.24.md) · [Presentation](plugin-contract-v0.22.md) · [Agent runs](plugin-agent-runs-v1.md) · [Classification](plugin-contract-v0.18.md)                                                                               |
| Forms                       | [Workspace navigation](plugin-contract-v0.3.md) · [Starter packs](plugin-contract-v0.4.md) · [Workflows](plugin-contract-v0.5.md) · [Insights](plugin-contract-v0.7.md)                                                                            |
| Workspaces                  | [Native UI](plugin-contract-v0.11.md) · [Actions](plugin-contract-v0.17.md) · [Admin navigation](plugin-contract-v0.15.md) · [Menu sections](plugin-navigation-sections-v1.md)                                                                     |
| Data and Knowledge          | [Publishing](plugin-contract-v0.9.md) · [Connection review](plugin-contract-v0.16.md) · [Document capture](plugin-document-capture-v1.md) · [Data Insight authorization](data-insight-authorization-v1.md) · [Persona helpers](persona-host-v1.md) |
| Integrations                | [Skill Connections](host-skill-connection-exec-v1.md) · [Inbound lifecycle](inbound-lifecycle-v1.md) · [Inbound configuration](inbound-registration-v1.md) · [Messaging](channel-messaging-v1.md) · [Approvals](plugin-contract-v0.23.md)          |
| Chat                        | [Interaction policies](plugin-contract-v0.14.md) · [Turn records](chat-turn-records-v1.md) · [Embedded identity](embedded-identity-assertion-v1.md)                                                                                                |
| Identity and administration | [Tenant provisioning](tenant-provisioning-v1.md) · [Workspace sessions](workspace-session-identity-v1.md) · [Login page](login-page-v1.md) · [Login access](login-access-v1.md)                                                                    |

## Platform maintainers

[Contributing](../CONTRIBUTING.md) · [Publishing npm packages](releasing.md) · [Changelog](../CHANGELOG.md) · [Security](../SECURITY.md) · [Design history](plans/)
