import type { PluginLoginAccessV1 } from "../src/index.js";
import { readFile } from "node:fs/promises";
import { Ajv2020 } from "ajv/dist/2020.js";
import { expect, it } from "vitest";
import {
  definePlugin,
  validateManifest,
  validateRegistration,
  validateLoginAccessV1,
  validateLoginAccessResultV1,
  validateLoginOperationResultV1,
} from "../src/index.js";
const declaration = {
  schemaVersion: "1",
  operations: ["policy", "record", "withdraw"],
};
const manifest = {
  id: "login-provider",
  name: "Provider",
  version: "1.0.0",
  description: "Access provider",
  apiVersion: "1.0",
  main: "./dist/index.js",
  minimumOpsRabbitVersion: "0.15.0",
  capabilities: { audit: { write: true } },
  loginPage: {
    schemaVersion: "1",
    entry: "./dist/login/index.js",
    styles: [],
    assets: [],
    accessProvider: "self",
  },
  loginAccess: declaration,
};
it("validates standalone access providers with schema/runtime parity and host minimum", async () => {
  const schema = JSON.parse(
    await readFile(
      new URL("../schemas/opsrabbit-plugin.schema.json", import.meta.url),
      "utf8",
    ),
  );
  const validator = new Ajv2020({ strict: false }).compile(schema);
  for (const input of [
    manifest,
    { ...manifest, minimumOpsRabbitVersion: "0.15.0-rc.1" },
    { ...manifest, minimumOpsRabbitVersion: "0.15.1-rc.1" },
    { ...manifest, minimumOpsRabbitVersion: "0.16.0-beta" },
    { ...manifest, minimumOpsRabbitVersion: "0.14.0" },
    {
      ...manifest,
      loginAccess: { ...declaration, operations: ["record", "record"] },
    },
    { ...manifest, loginAccess: { ...declaration, public: true } },
    { ...manifest, loginAccess: { ...declaration, operations: ["record\n"] } },
  ])
    expect(validator(input)).toBe(validateManifest(input).ok);
  expect(validateManifest(manifest).ok).toBe(true);
});
it("requires matching registration and both dedicated handlers", () => {
  const parsed = validateManifest(manifest).value!;
  const handlers = {
    checkAccess: async () => ({ allowed: false }),
    invoke: async () => ({ status: 200 as const, body: null }),
  };
  expect(
    validateRegistration(parsed, definePlugin({ loginAccess: handlers })),
  ).toEqual([]);
  expect(validateRegistration(parsed, {})).not.toEqual([]);
  const withoutAccess = { ...parsed };
  delete withoutAccess.loginAccess;
  expect(
    validateRegistration(withoutAccess, { loginAccess: handlers }),
  ).not.toEqual([]);
  expect(
    validateRegistration(parsed, {
      loginAccess: { checkAccess: handlers.checkAccess } as typeof handlers,
    }),
  ).not.toEqual([]);
});
it("bounds declarations and rejects malformed and overbroad provider results", () => {
  expect(validateLoginAccessV1(declaration).ok).toBe(true);
  for (const input of [
    null,
    {},
    { ...declaration, operations: [] },
    {
      ...declaration,
      operations: Array.from({ length: 17 }, (_, i) => `op${i}`),
    },
  ])
    expect(validateLoginAccessV1(input).ok).toBe(false);
  expect(validateLoginAccessResultV1({ allowed: false }).ok).toBe(true);
  for (const input of [
    null,
    { allowed: 1 },
    { allowed: true, userId: "other" },
  ])
    expect(validateLoginAccessResultV1(input).ok).toBe(false);
  expect(
    validateLoginOperationResultV1({ status: 409, body: { code: "changed" } })
      .ok,
  ).toBe(true);
  for (const input of [
    { status: 200, body: undefined },
    { status: 302, body: null },
    { status: 200, body: "x".repeat(524289) },
    { status: 200, body: { value: NaN } },
    { status: 200, body: new Date() },
    { status: 200, body: null, headers: {} },
  ])
    expect(validateLoginOperationResultV1(input).ok).toBe(false);
  const circular: Record<string, unknown> = {};
  circular.self = circular;
  expect(
    validateLoginOperationResultV1({ status: 200, body: circular }).ok,
  ).toBe(false);
});
it("provides an isolated authenticated broker harness with explicit operation limits", async () => {
  const { createTestLoginAccessV1 } = await import("../src/testing/index.js");
  const controller = new AbortController();
  const context = {
    actor: { kind: "user" as const, id: "test-user" },
    settings: {},
    signal: controller.signal,
    request: { ipAddress: null, userAgent: null },
  };
  const definition = {
    checkAccess: async () => ({ allowed: false }),
    invoke: async () => ({ status: 409 as const, body: { code: "changed" } }),
  };
  const broker = createTestLoginAccessV1(
    declaration as PluginLoginAccessV1,
    definition,
    context,
  );
  expect(await broker.checkAccess()).toBe(false);
  expect(await broker.invoke("record")).toEqual({
    status: 409,
    body: { code: "changed" },
  });
  await expect(broker.invoke("undeclared")).rejects.toThrow();
  controller.abort();
  await expect(broker.checkAccess()).rejects.toThrow();
});

it("publishes result schema for JSON consumers", async () => {
  const schema = JSON.parse(
    await readFile(
      new URL(
        "../schemas/opsrabbit-login-access-result.schema.json",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  const validate = new Ajv2020({ strict: false }).compile(schema);
  for (const value of [
    { allowed: true },
    { status: 409, body: { code: "changed" } },
    { allowed: 1 },
    { status: 302, body: null },
    { status: 200, body: null, headers: {} },
  ])
    expect(validate(value)).toBe(
      validateLoginAccessResultV1(value).ok ||
        validateLoginOperationResultV1(value).ok,
    );
});

it("validates optional trusted proxy setting references without exposing configuration", () => {
  const declaration = {
    schemaVersion: "1",
    operations: ["policy"],
    trustedProxyNetworksSetting: "login_proxies",
  };
  expect(validateLoginAccessV1(declaration).ok).toBe(true);
  expect(
    validateLoginAccessV1({
      ...declaration,
      trustedProxyNetworksSetting: "bad/path",
    }).ok,
  ).toBe(false);
  expect(
    validateManifest({
      ...manifest,
      loginAccess: declaration,
      settings: [
        { key: "login_proxies", label: "Proxies", type: "string_list" },
      ],
    }).ok,
  ).toBe(true);
  expect(validateManifest({ ...manifest, loginAccess: declaration }).ok).toBe(
    true,
  );
});
