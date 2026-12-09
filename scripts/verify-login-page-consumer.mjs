import { execFileSync, spawnSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const target = await mkdtemp(join(tmpdir(), "opsrabbit-login-consumer-"));
try {
  const packed = JSON.parse(
    execFileSync(
      "pnpm",
      [
        "--dir",
        "packages/plugin-sdk",
        "pack",
        "--pack-destination",
        target,
        "--json",
      ],
      { cwd: root, encoding: "utf8" },
    ),
  );
  await writeFile(
    join(target, "package.json"),
    JSON.stringify({
      private: true,
      type: "module",
      dependencies: { "@opsrabbit/plugin-sdk": `file:${packed.filename}` },
    }),
  );
  execFileSync(
    "npm",
    ["install", "--ignore-scripts", "--no-audit", "--no-fund"],
    { cwd: target, stdio: "inherit" },
  );
  await writeFile(
    join(target, "verify.mjs"),
    `
import assert from "node:assert/strict";
import { validateManifest, validateLoginAcceptanceRequestV1, validateLoginPageInventoryV1 } from "@opsrabbit/plugin-sdk";
import { createTestLoginAuthV1 } from "@opsrabbit/plugin-sdk/testing";
import schema from "@opsrabbit/plugin-sdk/login-acceptance-schema" with { type: "json" };
const loginPage = { schemaVersion: "1", entry: "./dist/login/index.js", styles: [], assets: [] };
assert.equal(validateManifest({ id: "existing", name: "Existing", description: "Existing plugin", version: "1.0.0", apiVersion: "1.0", main: "./dist/index.js", minimumOpsRabbitVersion: "0.14.0", loginPage, capabilities: { tools: [{ id: "status", risk: "read", audience: "all", requiredPermission: "read" }] } }).ok, true);
assert.deepEqual(validateLoginPageInventoryV1(loginPage, [{ path: "dist/login/index.js", bytes: 10 }]), []);
assert.equal(validateLoginAcceptanceRequestV1({ revision: "r1", locale: "en", documents: { terms: { version: "v1", accepted: true } } }).ok, true);
assert.equal(schema.additionalProperties, false);
assert.deepEqual(await createTestLoginAuthV1({ authenticated: true }).readiness(), { state: "ready", policy: null });
`,
  );
  execFileSync("node", ["verify.mjs"], { cwd: target, stdio: "inherit" });
  const compiler = join(root, "node_modules/typescript/bin/tsc");
  const args = [
    "--strict",
    "--exactOptionalPropertyTypes",
    "--noEmit",
    "--target",
    "ES2022",
    "--module",
    "NodeNext",
    "--moduleResolution",
    "NodeNext",
    "--lib",
    "ES2022,DOM",
  ];
  await writeFile(
    join(target, "valid.ts"),
    `
import type { OpsRabbitLoginContextV1, OpsRabbitLoginModuleV1, PluginManifest } from "@opsrabbit/plugin-sdk";
export const module: OpsRabbitLoginModuleV1 = { mount(target, context) { target.textContent = context.locale; return { destroy() { target.replaceChildren(); } }; } };
export async function signIn(context: OpsRabbitLoginContextV1) { const result = await context.auth.signInWithPassword({email: "user@example.test", password: "test"}); return result.state; }
export function optional(manifest: PluginManifest) { return manifest.loginPage?.entry; }
`,
  );
  execFileSync("node", [compiler, ...args, "valid.ts"], {
    cwd: target,
    stdio: "inherit",
  });
  await writeFile(
    join(target, "invalid.ts"),
    `
import type { OpsRabbitLoginContextV1 } from "@opsrabbit/plugin-sdk";
export function token(context: OpsRabbitLoginContextV1) { return context.auth.token; }
`,
  );
  const negative = spawnSync("node", [compiler, ...args, "invalid.ts"], {
    cwd: target,
    encoding: "utf8",
  });
  if (
    negative.error ||
    negative.status !== 2 ||
    !negative.stdout.includes("TS2339") ||
    !negative.stdout.includes("invalid.ts(3,")
  )
    throw new Error("Login context must not expose tokens.");
  process.stdout.write(
    "Login capability verified against packed SDK outside workspace.\n",
  );
} finally {
  await rm(target, { recursive: true, force: true });
}
