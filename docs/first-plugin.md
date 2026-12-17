# Build your first plugin

[Docs](README.md) · [Setup](start-here.md) · [File map](plugin-anatomy.md)

Build **Status Lab**, a tool an agent can call to ask about a service. It always says `unknown` because it has no monitoring connection. That makes it safe to learn without credentials, a server or a model. You'll teach it to ignore extra spaces in service names.

## 1. Generate a project

After [setup](start-here.md), open a terminal in a writable parent directory. Run the lines in order. The first downloads the pinned generator from npm and runs it once. Stop if any command fails.

```bash
npm exec --yes --package=@opsrabbit/create-plugin@0.42.0 -- opsrabbit-plugin create status-lab --starter basic-readonly
cd status-lab
npm install
npm run check
npm run test:coverage
```

Open the new folder in your editor. Keep the terminal there. The type check should finish without errors and three tests should pass. The tests call the tool directly with a simulated tenant, covering progress, a named service and omitted input. Read [what each file does](plugin-anatomy.md) before editing.

## 2. Write a test first

Create `test/service.test.ts` with this entire file. The spaces inside the input string are intentional.

```ts
import { createTestContext } from "@opsrabbit/plugin-sdk/testing";
import { expect, it } from "vitest";
import { plugin } from "../src/index.js";

it("trims service names before reporting status", async () => {
  const result = await plugin.tools?.[0]?.run(
    { service: " api " },
    createTestContext({ tenantId: "tenant-a" }),
  );
  expect(result).toEqual({
    kind: "opsrabbit.tool-result/v1",
    text: "Service api status is unknown for tenant tenant-a.",
    value: { tenantId: "tenant-a", service: "api", status: "unknown" },
  });
});
```

Run `npm test`. Only the new test should fail. Look at the difference between `" api "` and `"api"`. A missing module or syntax error means the test hasn't reached the behavior yet.

## 3. Change the behavior

In `src/index.ts`, replace only `const service = input.service ?? 'all';` with this line.

```ts
const service = input.service?.trim() ?? "all";
```

The question mark skips trimming when the value is absent. The double question mark supplies the original default. A string of spaces becomes empty. Before connecting a real service, validate untrusted input and reject invalid names. The tool still uses the host's tenant ID and makes no network calls.

## 4. Build and verify

```bash
npm run check
npm run test:coverage
npm run build
npm run plugin:check
npm run plugin:pack
```

Expect four passing tests. The build writes JavaScript to `dist/`. The checker loads that code and compares its registrations with `opsrabbit.plugin.json`. Look for **Plugin is valid.** Always rebuild after source edits. Only run these commands on code you trust.

Find `release/status-lab-0.1.0.zip`. Open the ZIP with your archive viewer and locate `opsrabbit.plugin.json` and `dist/index.js`. Keep the archive intact.

## 5. Try the compiled tool locally

From the same directory run this single line. It imports the compiled plugin and prints the result without calling an agent.

```bash
node --input-type=module -e "import plugin from './dist/index.js'; import { createTestContext } from '@opsrabbit/plugin-sdk/testing'; console.log((await plugin.tools[0].run({service:' api '},createTestContext({tenantId:'tenant-a'}))).text)"
```

Expect `Service api status is unknown for tenant tenant-a.` You have exercised real plugin code with a simulated host. Continue to [install and use](install-and-use.md) or [fix a failed step](troubleshooting.md).
