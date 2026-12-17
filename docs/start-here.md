# Start here

[Documentation index](README.md) · [Glossary](glossary.md)

A plugin adds a feature to an existing OpsRabbit installation. Imagine asking an agent about a service. The agent can use a **tool** supplied by a plugin. OpsRabbit decides whether the user may call it and tells the tool which customer workspace (tenant) is active.

## Choose your path

- **I have a ZIP.** Ask a deployment administrator to [review and deploy it](install-and-use.md). No developer tools needed.
- **I want to use an installed feature.** [Try the status tool](install-and-use.md#3-use-the-tool) or find the relevant workflow in the [user guide](user-guide.md).
- **I want to build one.** Follow setup below, then [build Status Lab](first-plugin.md). After that, choose a [starter](starter-reference.md) and follow a [recipe](cookbook.md).
- **I maintain the SDK or CLI.** Use [contributor setup](../CONTRIBUTING.md). The platform uses pnpm. Generated projects use npm.

## Set up a development computer

Use macOS or Linux. On Windows use a Linux shell under WSL and install Node inside that environment. The generator checks paths using forward slashes.

1. Install Node.js 24.22.1 with npm from the [Node release directory](https://nodejs.org/dist/v24.22.1/) for your OS and processor. If you already use nvm, use the next step instead of downloading an installer.
2. Open a writable folder in your editor and open its terminal. For nvm, run `nvm install 24.22.1` and `nvm use 24.22.1` there. Run `node --version` and `npm --version` separately. Expect `v24.22.1` and a numeric npm version. The examples were checked with npm 11.19.1.
3. Stay in that terminal. If you open another, reselect the Node version. You need internet access to npm. Keep the name `status-lab` free. Commands starting with `cd` change the current folder.
4. Read the [five-step tutorial](first-plugin.md). Copy commands one line at a time. Edit files in your editor and save them before running checks.

No TypeScript compiler or CLI needs to be installed globally. The project installs those tools. For the live section only, arrange a test tenant, a deployment administrator, a tenant administrator and access to a configured chat agent. One person can hold multiple roles.
