import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const output = await mkdtemp(join(tmpdir(), "opsrabbit-package-verification-"));
const packageDirectories = ["packages/plugin-sdk", "packages/create-plugin"];
const forbiddenFiles = [
  /(^|\/)test\//,
  /consumer-fixture/,
  /tsconfig/,
  /vitest/,
  /(^|\/)src\//,
];
const forbiddenContent = [
  /apps\/backend\/src/,
  /OPSRABBIT_NODE_DATABASE_URL/,
  /BETTER_AUTH_SECRET/,
];

try {
  for (const packageDirectory of packageDirectories) {
    const raw = execFileSync(
      "pnpm",
      [
        "--dir",
        packageDirectory,
        "pack",
        "--pack-destination",
        output,
        "--json",
      ],
      { cwd: root, encoding: "utf8" },
    );
    const result = JSON.parse(raw);
    const paths = result.files.map((file) => file.path);
    const bad = paths.filter(
      (path) =>
        path.endsWith(".map") ||
        (!path.startsWith("assets/") &&
          forbiddenFiles.some((pattern) => pattern.test(path))),
    );
    if (bad.length > 0)
      throw new Error(
        `${packageDirectory} contains forbidden packed files:\n${bad.join("\n")}`,
      );
    for (const required of ["README.md", "LICENSE", "NOTICE", "package.json"]) {
      if (!paths.includes(required))
        throw new Error(`${packageDirectory} is missing ${required}`);
    }
    const manifest = JSON.parse(
      await readFile(join(root, packageDirectory, "package.json"), "utf8"),
    );
    if (manifest.name === "@opsrabbit/plugin-sdk")
      for (const schema of [
        "schemas/opsrabbit-plugin.schema.json",
        "schemas/opsrabbit-login-acceptance.schema.json",
        "schemas/opsrabbit-form-starter-pack.schema.json",
        "schemas/opsrabbit-structured-classification-request.schema.json",
        "schemas/opsrabbit-structured-classification-result.schema.json",
        "schemas/opsrabbit-channel-approval-decision.schema.json",
        "schemas/opsrabbit-channel-approval-cleanup.schema.json",
        "schemas/opsrabbit-channel-messaging-input.schema.json",
        "schemas/opsrabbit-channel-messaging-reference-request.schema.json",
        "schemas/opsrabbit-channel-messaging-reference-result.schema.json",
        "schemas/opsrabbit-inbound-lifecycle-event.schema.json",
        "schemas/opsrabbit-plugin-inbound-registration.schema.json",
        "schemas/opsrabbit-plugin-inbound-configuration-request.schema.json",
        "schemas/opsrabbit-plugin-inbound-configuration.schema.json",
        "schemas/opsrabbit-plugin-resource-query.schema.json",
        "schemas/opsrabbit-plugin-resource-registration.schema.json",
        "schemas/opsrabbit-plugin-resource-deletion.schema.json",
        "schemas/opsrabbit-plugin-resource-capability.schema.json",
        "schemas/opsrabbit-plugin-resource-transaction.schema.json",
        "schemas/opsrabbit-plugin-source-inbound-binding.schema.json",
        "schemas/opsrabbit-structured-enrichment-input.schema.json",
        "schemas/opsrabbit-structured-enrichment-result.schema.json",
        "schemas/opsrabbit-chat-turn-records-request.schema.json",
        "schemas/opsrabbit-chat-turn-records-result.schema.json",
        "schemas/opsrabbit-tenant-provisioning-request.schema.json",
        "schemas/opsrabbit-tenant-provisioning-result.schema.json",
      ])
        if (!paths.includes(schema))
          throw new Error(`SDK package is missing public schema ${schema}`);
    if (manifest.name === "@opsrabbit/plugin-sdk")
      for (const file of [
        "dist/contracts/agent-runs.d.ts",
        "dist/validation/agent-runs.js",
        "dist/validation/agent-runs.d.ts",
        "dist/testing/agent-run-observation.js",
        "dist/testing/agent-run-observation.d.ts",
      ])
        if (!paths.includes(file))
          throw new Error(`SDK package is missing agent run module ${file}`);
    if (manifest.name === "@opsrabbit/plugin-sdk")
      for (const file of [
        "dist/contracts/document-capture.js",
        "dist/contracts/document-capture.d.ts",
        "dist/validation/document-capture.js",
        "dist/validation/document-capture.d.ts",
      ])
        if (!paths.includes(file))
          throw new Error(
            `SDK package is missing document capture module ${file}`,
          );
    if (manifest.name === "@opsrabbit/plugin-sdk")
      for (const file of [
        "dist/contracts/tenant-provisioning.js",
        "dist/contracts/tenant-provisioning.d.ts",
        "dist/validation/tenant-provisioning.js",
        "dist/validation/tenant-provisioning.d.ts",
        "dist/testing/tenant-provisioning.js",
        "dist/testing/tenant-provisioning.d.ts",
      ])
        if (!paths.includes(file))
          throw new Error(
            `SDK package is missing tenant provisioning module ${file}`,
          );
    if (manifest.name === "@opsrabbit/plugin-sdk")
      for (const file of [
        "dist/contracts/login-access.js",
        "dist/contracts/login-access.d.ts",
        "dist/validation/login-access.js",
        "dist/testing/login-access.js",
        "schemas/opsrabbit-login-access-result.schema.json",
      ])
        if (!paths.includes(file))
          throw new Error(`SDK package is missing login access module ${file}`);
    if (
      manifest.name === "@opsrabbit/create-plugin" &&
      !paths.some((path) => path.startsWith("assets/starters/"))
    ) {
      throw new Error("CLI package is missing starter/reference assets");
    }
    if (
      manifest.name === "@opsrabbit/create-plugin" &&
      !paths.includes("assets/starters/agent-run/src/observe.ts.tmpl")
    )
      throw new Error("CLI package is missing the agent run starter");
    if (
      manifest.name === "@opsrabbit/create-plugin" &&
      !paths.includes("assets/starters/document-capture/src/index.ts.tmpl")
    )
      throw new Error("CLI package is missing the document capture starter");
    if (manifest.name === "@opsrabbit/plugin-sdk") {
      const consumer = join(output, "login-access-consumer");
      await mkdir(consumer);
      await writeFile(
        join(consumer, "package.json"),
        JSON.stringify({ private: true, type: "module" }),
      );
      execFileSync(
        "npm",
        [
          "install",
          "--ignore-scripts",
          "--no-audit",
          "--no-fund",
          resolve(result.filename),
        ],
        { cwd: consumer, stdio: "pipe" },
      );
      await writeFile(
        join(consumer, "consumer.mts"),
        `
import { definePlugin, validateLoginAccessV1, type PluginLoginAccessV1, type PluginLoginAccessContextV1, type LoginPluginBrokerV1 } from '@opsrabbit/plugin-sdk';
import { createTestLoginAccessV1 } from '@opsrabbit/plugin-sdk/testing';
import schema from '@opsrabbit/plugin-sdk/login-access-result-schema' with {type:'json'};
const declaration:PluginLoginAccessV1={schemaVersion:'1',operations:['policy']};
const context:PluginLoginAccessContextV1={actor:{kind:'user',id:'synthetic-user'},settings:{},signal:new AbortController().signal,request:{ipAddress:null,userAgent:null}};
const backend=definePlugin({loginAccess:{async checkAccess(){return {allowed:false};},async invoke(){return {status:409,body:{code:'changed'}};}}}).loginAccess!;
const broker:LoginPluginBrokerV1=createTestLoginAccessV1(declaration,backend,context);
if(!validateLoginAccessV1(declaration).ok || schema.oneOf.length!==2 || (await broker.invoke('policy')).status!==409)throw new Error('Packed login contract failed');
`,
      );
      await writeFile(
        join(consumer, "tsconfig.json"),
        JSON.stringify({
          compilerOptions: {
            strict: true,
            target: "ES2022",
            module: "NodeNext",
            moduleResolution: "NodeNext",
            resolveJsonModule: true,
            types: [],
            skipLibCheck: true,
          },
          files: ["consumer.mts"],
        }),
      );
      execFileSync(
        process.execPath,
        [
          join(root, "node_modules/typescript/bin/tsc"),
          "-p",
          join(consumer, "tsconfig.json"),
        ],
        { cwd: consumer, stdio: "pipe" },
      );
      execFileSync(process.execPath, [join(consumer, "consumer.mjs")], {
        cwd: consumer,
        stdio: "pipe",
      });
    }
    const listing = execFileSync("tar", ["-xOzf", result.filename], {
      encoding: "utf8",
      maxBuffer: 20 * 1024 * 1024,
    });
    for (const pattern of forbiddenContent) {
      if (pattern.test(listing))
        throw new Error(
          `${manifest.name} packed content matches forbidden pattern ${pattern}`,
        );
    }
  }
} finally {
  await rm(output, { recursive: true, force: true });
}

process.stdout.write("Packed package inventories are clean.\n");
