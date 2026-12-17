# OpsRabbit Plugin Platform

Build a plugin to add a tool, workflow, integration or workspace to OpsRabbit. You can build, test and package one with public npm packages alone.

**[Start here](docs/start-here.md)** if you're new. The [first plugin tutorial](docs/first-plugin.md) takes you from an empty directory to a working read-only tool. No private checkout, credentials or model required.

## Quickstart for TypeScript developers

Use Node 24.22.1 with npm. Run these commands in a writable directory outside this repository. Run builds and checks only on trusted code. The checker imports the compiled entry.

```bash
npm exec --yes --package=@opsrabbit/create-plugin@0.42.0 -- opsrabbit-plugin create status-lab --starter basic-readonly
cd status-lab
npm install
npm run check
npm run test:coverage
npm run build
npm run plugin:check
npm run plugin:pack
```

Expect three passing tests, **Plugin is valid.** and `release/status-lab-0.1.0.zip`. Continue with [the first edit](docs/first-plugin.md#2-write-a-test-first) or [install the ZIP](docs/install-and-use.md). The tool reports a simulated status. It does not create a menu item.

## Documentation index

| Goal                  | Guides                                                                                                                                |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Learn the basics      | [Start here](docs/start-here.md) · [Glossary](docs/glossary.md) · [Architecture](docs/architecture.md)                                |
| Build and test        | [First plugin](docs/first-plugin.md) · [Project files](docs/plugin-anatomy.md) · [Cookbook](docs/cookbook.md)                         |
| Install and use       | [Admin and user walkthrough](docs/install-and-use.md) · [User guide](docs/user-guide.md) · [Troubleshooting](docs/troubleshooting.md) |
| Choose a capability   | [All 15 starters](docs/starter-reference.md) · [Compatibility](docs/compatibility.md) · [Complete contract index](docs/README.md)     |
| Go further            | [Course and capstone](docs/training-course.md) · [Production checklist](docs/production-checklist.md)                                 |
| Maintain the platform | [Contributing](CONTRIBUTING.md) · [Releases](docs/releasing.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md)                 |

## Public packages and trust

- [@opsrabbit/create-plugin](packages/create-plugin/README.md) generates a standalone project with examples, tests and workflows.
- [@opsrabbit/plugin-sdk](packages/plugin-sdk/README.md) provides types, schemas, validators and a test harness.

The manifest requests capabilities. The compiled entry must match it. OpsRabbit enforces identity, tenant boundaries, permissions, approval and audit. A local test cannot grant production access. Keep credentials and customer data out of packages.

## Develop the platform

For contributors working in this checkout, use the pinned Node and pnpm versions.

```bash
nvm use
corepack enable
pnpm install --frozen-lockfile
pnpm quality
```
