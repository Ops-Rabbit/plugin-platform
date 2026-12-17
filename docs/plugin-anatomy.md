# What is in my plugin?

[Documentation index](README.md) · [Return to the tutorial](first-plugin.md#2-write-a-test-first)

Open the generated Status Lab directory. Start with the first three files.

| File or folder                                             | What to look for                                                                                                                                                                                                               |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `opsrabbit.plugin.json`                                    | The manifest. Find the package ID `status-lab`, entry `./dist/index.js` and tool ID `status-summary`. The host reads this before accepting code.                                                                               |
| `src/index.ts`                                             | TypeScript implementation. `definePlugin` groups registrations. The named export supports the tests and the default export loads the plugin. Read `run` to see how input, host context and optional progress produce a result. |
| `test/plugin.test.ts`                                      | Vitest examples that simulate the host, inspect progress and compare the exact response for two tenant IDs.                                                                                                                    |
| `package.json` and `package-lock.json`                     | Scripts, version and dependencies. npm creates the lockfile on install. Keep it with your project for repeatable installs.                                                                                                     |
| `.nvmrc`, `tsconfig.json`, `tsconfig.build.json`           | Node version, type checking and compilation settings.                                                                                                                                                                          |
| `vitest.config.ts`                                         | Coverage thresholds. Inspect failing branches before changing behavior.                                                                                                                                                        |
| `scaffold.json`                                            | Which starter, generator and SDK range created this project.                                                                                                                                                                   |
| `README.md`, `AGENTS.md`, `LICENSE`, `NOTICE`              | Project instructions, coding guidance and redistribution terms. Review before publishing.                                                                                                                                      |
| `.github/workflows/` and `scripts/plan-plugin-release.mjs` | CI checks and release automation. Read the generated README before pushing to a repository with Actions enabled.                                                                                                               |
| `node_modules/`, `coverage/`, `dist/`                      | Installed dependencies, test reports and compiled output. Edit source, then regenerate these.                                                                                                                                  |
| `release/`, `release-assets/`                              | Manual ZIP and full release set respectively. Upload only the intended plugin ZIP.                                                                                                                                             |

Changing the message affects source and expected test results. Changing a tool ID also affects the manifest, agent selections and callers. Keep released IDs stable. The [architecture](architecture.md) explains who checks these boundaries.
