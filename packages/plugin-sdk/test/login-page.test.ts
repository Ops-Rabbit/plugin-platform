import { readFile } from "node:fs/promises";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, it } from "vitest";
import {
  validateLoginPageV1,
  validateLoginAcceptanceRequestV1,
  validateLoginPageInventoryV1,
  validateManifest,
  type PluginLoginPageV1,
} from "../src/index.js";

const page: PluginLoginPageV1 = {
  schemaVersion: "1",
  entry: "./dist/login/index.js",
  styles: ["./dist/login/style.css"],
  assets: ["./dist/login/assets/logo.png"],
};
const manifest = {
  id: "existing-plugin",
  name: "Existing plugin",
  version: "1.0.0",
  description: "A plugin with optional login.",
  apiVersion: "1.0",
  main: "./dist/index.js",
  minimumOpsRabbitVersion: "0.14.0",
  loginPage: page,
  capabilities: {
    tools: [
      {
        id: "status",
        risk: "read",
        audience: "all",
        requiredPermission: "read",
      },
    ],
  },
};
const accepted = {
  revision: "r1",
  locale: "en-IN",
  documents: { terms: { version: "v1", accepted: true } },
};

describe("login page public contract", () => {
  it("keeps workspace styles outside the public login namespace", async () => {
    const schema = JSON.parse(
      await readFile(
        new URL("../schemas/opsrabbit-plugin.schema.json", import.meta.url),
        "utf8",
      ),
    );
    const validate = new Ajv2020({ strict: true }).compile(schema);
    const candidate = {
      ...manifest,
      navigation: {
        kind: "plugin_workspace",
        moduleKey: "existing",
        path: "/apps/existing",
        icon: "building",
        fallbackTitle: "Existing",
      },
      frontend: {
        kind: "native_workspace",
        entry: "./dist/frontend.js",
        styles: ["./dist/workspace.css"],
        assets: [],
        sdkVersion: "1",
        mountIsolation: "shadow_dom",
        capabilities: ["actor.email.read"],
      },
    };
    expect(validateManifest(candidate).ok).toBe(true);
    expect(Boolean(validate(candidate))).toBe(true);
    for (const styles of [
      ["./dist/login/style.css"],
      ["./dist/LOGIN/style.css"],
    ]) {
      const invalid = {
        ...candidate,
        frontend: { ...candidate.frontend, styles },
      };
      expect(validateManifest(invalid).ok).toBe(false);
      expect(Boolean(validate(invalid))).toBe(false);
    }
  });

  it("rejects case aliases of the reserved public assets directory", () => {
    expect(
      validateLoginPageV1({ ...page, entry: "./dist/login/ASSETS/index.js" })
        .ok,
    ).toBe(false);
    expect(
      validateLoginPageV1({
        ...page,
        styles: ["./dist/login/AsSeTs/style.css"],
      }).ok,
    ).toBe(false);
  });

  it("rejects private entry path aliases of the public login subtree", async () => {
    const schema = JSON.parse(
      await readFile(
        new URL("../schemas/opsrabbit-plugin.schema.json", import.meta.url),
        "utf8",
      ),
    );
    const validate = new Ajv2020({ strict: true }).compile(schema);
    for (const main of [
      "./dist//login/index.js",
      "./dist/LOGIN/index.js",
      "./dist/login/index.js",
    ]) {
      expect(validateManifest({ ...manifest, main }).ok).toBe(false);
      expect(Boolean(validate({ ...manifest, main }))).toBe(false);
    }
  });

  it("rejects undeclared public inventory records", () => {
    const inventory = [page.entry, ...page.styles, ...page.assets].map(
      (path) => ({ path: path.slice(2), bytes: 10 }),
    );
    expect(
      validateLoginPageInventoryV1(page, [
        ...inventory,
        { path: "dist/login/assets/undeclared.js", bytes: 10 },
      ]),
    ).not.toEqual([]);
  });

  it("keeps higher prerelease compatibility in schema parity", async () => {
    const schema = JSON.parse(
      await readFile(
        new URL("../schemas/opsrabbit-plugin.schema.json", import.meta.url),
        "utf8",
      ),
    );
    const validate = new Ajv2020({ strict: true }).compile(schema);
    for (const minimumOpsRabbitVersion of [
      "0.14.0-beta",
      "0.14.0",
      "0.14.1-beta",
      "0.15.0-beta",
      "1.0.0-beta",
    ])
      expect(Boolean(validate({ ...manifest, minimumOpsRabbitVersion }))).toBe(
        validateManifest({ ...manifest, minimumOpsRabbitVersion }).ok,
      );
  });

  it("keeps acceptance schema and runtime structural validation aligned", async () => {
    const schema = JSON.parse(
      await readFile(
        new URL(
          "../schemas/opsrabbit-login-acceptance.schema.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const validate = new Ajv2020({ strict: true }).compile(schema);
    for (const input of [
      accepted,
      null,
      {},
      { ...accepted, revision: "r1\n" },
      { ...accepted, userId: "other" },
      { ...accepted, documents: [] },
      {
        ...accepted,
        documents: [{ id: "terms", version: "1", accepted: false }],
      },
    ])
      expect(Boolean(validate(input))).toBe(
        validateLoginAcceptanceRequestV1(input).ok,
      );
  });

  it("adds login to an ordinary plugin without navigation or frontend", () => {
    expect(validateManifest(manifest).ok).toBe(true);
    expect(validateManifest({ ...manifest, loginPage: undefined }).ok).toBe(
      true,
    );
    expect(
      validateManifest({ ...manifest, minimumOpsRabbitVersion: "0.13.0" }).ok,
    ).toBe(false);
    expect(validateManifest({ ...manifest, main: page.entry }).ok).toBe(false);
  });
  it("agrees with the published manifest schema on structural inputs", async () => {
    const schema = JSON.parse(
      await readFile(
        new URL("../schemas/opsrabbit-plugin.schema.json", import.meta.url),
        "utf8",
      ),
    );
    const validate = new Ajv2020({ strict: true }).compile(schema);
    for (const candidate of [
      manifest,
      { ...manifest, minimumOpsRabbitVersion: "0.13.9" },
      { ...manifest, minimumOpsRabbitVersion: undefined },
      ...[
        null,
        {},
        { ...page, extra: true },
        { ...page, schemaVersion: "2" },
        { ...page, entry: "./dist/private.js" },
        { ...page, entry: "./dist/login/../private.js" },
        { ...page, assets: ["./dist/login/source.js.map"] },
        { ...page, styles: [page.entry] },
      ].map((loginPage) => ({ ...manifest, loginPage })),
    ])
      expect(Boolean(validate(candidate))).toBe(validateManifest(candidate).ok);
  });
  it.each([
    null,
    [],
    false,
    {},
    { ...page, styles: null },
    { ...page, styles: Array(9).fill("./dist/login/a.css") },
    { ...page, assets: ["./dist/login/a.png", "./dist/login/a.png"] },
    { ...page, assets: [page.entry] },
    { ...page, entry: "https://example.test/login.js" },
    { ...page, entry: "./dist/login/x.js\n" },
    { ...page, entry: "./dist/login/a?b.js" },
    { ...page, entry: "./dist/login/" + "a".repeat(241) + ".js" },
    Object.create({ ...page }),
    { ...page, [Symbol("private")]: true },
    Object.defineProperty({ ...page }, "entry", {
      get: () => {
        throw new Error("must not read accessor");
      },
    }),
  ])("rejects unsafe page declaration %#", (input) => {
    expect(validateLoginPageV1(input).ok).toBe(false);
  });
  it("validates the exact public inventory", () => {
    const inventory = [page.entry, ...page.styles, ...page.assets].map(
      (path) => ({ path: path.slice(2), bytes: 10 }),
    );
    expect(validateLoginPageInventoryV1(page, inventory)).toEqual([]);
    expect(validateLoginPageInventoryV1(page, inventory.slice(1))).not.toEqual(
      [],
    );
    expect(
      validateLoginPageInventoryV1(page, [...inventory, inventory[0]!]),
    ).not.toEqual([]);
    for (const bytes of [-1, 0, 1.5, Number.NaN, 1_048_577]) {
      expect(
        validateLoginPageInventoryV1(page, [
          { ...inventory[0]!, bytes },
          ...inventory.slice(1),
        ]),
      ).not.toEqual([]);
    }
    expect(
      validateLoginPageInventoryV1(
        {
          ...page,
          assets: Array.from(
            { length: 5 },
            (_, i) => `./dist/login/assets/a${i}.png` as const,
          ),
        },
        [
          ...inventory.slice(0, 2),
          ...Array.from({ length: 5 }, (_, i) => ({
            path: `dist/login/assets/a${i}.png`,
            bytes: 1_048_576,
          })),
        ],
      ),
    ).not.toEqual([]);
    expect(
      validateLoginPageInventoryV1(
        { ...page, schemaVersion: "2" } as unknown as PluginLoginPageV1,
        [],
      ),
    ).not.toEqual([]);
  });
  it("requires explicit acceptance without caller-supplied identity", () => {
    expect(validateLoginAcceptanceRequestV1(accepted).value).toEqual(accepted);
    for (const input of [
      null,
      { ...accepted, userId: "other" },
      { ...accepted, locale: "" },
      { ...accepted, revision: "" },
      { ...accepted, documents: [] },
      {
        ...accepted,
        documents: Object.fromEntries(
          Array.from({ length: 9 }, (_, i) => [
            `d${i}`,
            accepted.documents.terms,
          ]),
        ),
      },
      { ...accepted, documents: [null] },
      { ...accepted, documents: [{ id: "", version: "", accepted: false }] },
      {
        ...accepted,
        documents: { terms: { version: "v1", accepted: true, extra: true } },
      },
    ])
      expect(validateLoginAcceptanceRequestV1(input).ok).toBe(false);
  });
});
