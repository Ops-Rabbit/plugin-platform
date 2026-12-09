import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkPluginDirectory } from "../src/commands/check.js";
import { createPlugin } from "../src/commands/create.js";
import { validatePluginDirectory } from "../src/commands/validate.js";

async function preparedPlugin(): Promise<string> {
  const parent = await mkdtemp(join(tmpdir(), "opsrabbit-check-"));
  const target = join(parent, "valid");
  await createPlugin({
    name: "Valid",
    starter: "basic-readonly",
    output: target,
  });
  await mkdir(join(target, "dist"));
  await writeFile(
    join(target, "dist", "index.js"),
    `export default { tools: [{ id: "status-summary", description: "Status", risk: "read", audience: "all", requiredPermission: "read", async run() { return null; } }] };\n`,
  );
  return target;
}

describe("plugin directory validation", () => {
  it("rejects login asset spelling that differs from the packaged filesystem path", async () => {
    const target = await preparedPlugin();
    try {
      const manifestPath = join(target, "opsrabbit.plugin.json");
      const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
      await writeFile(
        manifestPath,
        JSON.stringify({
          ...manifest,
          minimumOpsRabbitVersion: "0.14.0",
          loginPage: {
            schemaVersion: "1",
            entry: "./dist/login/INDEX.js",
            styles: [],
            assets: [],
          },
        }),
      );
      await mkdir(join(target, "dist", "login"));
      await writeFile(
        join(target, "dist", "login", "index.js"),
        "export function mount() {};",
      );
      expect(
        (await validatePluginDirectory(target)).issues.length,
      ).toBeGreaterThan(0);
    } finally {
      await rm(target, { recursive: true, force: true });
    }
  });

  it("validates separate public login files on an existing plugin", async () => {
    const target = await preparedPlugin();
    try {
      const manifestPath = join(target, "opsrabbit.plugin.json");
      const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
      await writeFile(
        manifestPath,
        JSON.stringify({
          ...manifest,
          minimumOpsRabbitVersion: "0.14.0",
          loginPage: {
            schemaVersion: "1",
            entry: "./dist/login/index.js",
            styles: [],
            assets: [],
          },
        }),
      );
      expect(
        (await validatePluginDirectory(target)).issues.length,
      ).toBeGreaterThan(0);
      await mkdir(join(target, "dist", "login"));
      await writeFile(
        join(target, "dist", "login", "index.js"),
        "export function mount() {};",
      );
      expect((await validatePluginDirectory(target)).issues).toEqual([]);
      await rm(join(target, "dist", "login", "index.js"));
      await symlink(
        join(target, "dist", "index.js"),
        join(target, "dist", "login", "index.js"),
      );
      expect((await validatePluginDirectory(target)).issues).toContainEqual(
        expect.objectContaining({ code: "asset-read" }),
      );
    } finally {
      await rm(target, { recursive: true, force: true });
    }
  });

  it("requires localized Inbound business configuration labels in every declared locale", async () => {
    const target = await preparedPlugin();
    try {
      const file = join(target, "opsrabbit.plugin.json");
      const manifest = JSON.parse(await readFile(file, "utf8"));
      manifest.database = { migrationsPath: "./migrations/sql" };
      manifest.localization = {
        schemaVersion: "1",
        defaultLocale: "en",
        supportedLocales: ["en", "es"],
        path: "./locales/messages",
      };
      manifest.capabilities = {
        ...manifest.capabilities,
        database: { mode: "plugin_schema" },
        audit: { write: true },
        localization: { schemaVersion: "1" },
        inboundLifecycle: { schemaVersion: "1" },
        resourceRecords: {
          schemaVersion: "1",
          kinds: {
            incident: {
              labelKey: "incident.title",
              descriptionKey: "incident.description",
              retention: {
                defaultMode: "retain_indefinitely",
                supportedModes: [
                  "do_not_persist",
                  "retain_for_days",
                  "retain_indefinitely",
                ],
              },
            },
          },
        },
        actions: [
          { id: "read-config", requiredRole: "admin", risk: "read" },
          { id: "write-config", requiredRole: "admin", risk: "write" },
        ],
        inboundRegistration: {
          schemaVersion: "1",
          resourceKind: "incident",
          sourceProviders: ["webhook"],
          labelKey: "incident.save",
          descriptionKey: "incident.description",
          configuration: {
            readActionId: "read-config",
            writeActionId: "write-config",
            fields: [
              {
                key: "mapping",
                type: "json",
                default: {},
                labelKey: "incident.mapping",
                descriptionKey: "incident.mapping.description",
              },
            ],
          },
        },
      };
      await mkdir(join(target, "migrations/sql"), { recursive: true });
      await writeFile(
        join(target, "migrations/sql/0001_fixture.sql"),
        "CREATE TABLE example(id text);\n",
      );
      await mkdir(join(target, "migrations/sql/meta"), { recursive: true });
      await writeFile(
        join(target, "migrations/sql/meta/_journal.json"),
        JSON.stringify({
          version: "7",
          dialect: "postgresql",
          entries: [
            {
              idx: 0,
              version: "7",
              when: 1,
              tag: "0001_fixture",
              breakpoints: true,
            },
          ],
        }),
      );
      await mkdir(join(target, "locales/messages"), { recursive: true });
      const messages = {
        "incident.title": "Incidents",
        "incident.save": "Save incidents",
        "incident.description": "Registration",
        "incident.mapping": "Mapping",
        "incident.mapping.description": "Business field mapping",
      };
      for (const locale of ["en", "es"])
        await writeFile(
          join(target, `locales/messages/${locale}.json`),
          JSON.stringify(messages),
        );
      await writeFile(file, JSON.stringify(manifest));
      expect((await validatePluginDirectory(target)).issues).toEqual([]);
      await writeFile(
        join(target, "locales/messages/es.json"),
        JSON.stringify({
          ...messages,
          "incident.mapping.description": undefined,
        }),
      );
      expect((await validatePluginDirectory(target)).issues).toContainEqual(
        expect.objectContaining({ code: "missing-key" }),
      );
    } finally {
      await rm(target, { recursive: true, force: true });
    }
  });

  it("validates required localization bundles", async () => {
    const parent = await mkdtemp(join(tmpdir(), "opsrabbit-localization-"));
    const target = join(parent, "policy");
    await createPlugin({
      name: "Policy",
      starter: "interaction-policy",
      output: target,
    });
    const originalBundle = await readFile(
      join(target, "locales", "messages", "en.json"),
      "utf8",
    );
    expect((await validatePluginDirectory(target)).issues).toEqual([]);
    await writeFile(
      join(target, "locales", "messages", "extra.json"),
      JSON.stringify({ secret: "must not ship" }),
    );
    expect((await validatePluginDirectory(target)).issues).toContainEqual(
      expect.objectContaining({ code: "undeclared-asset" }),
    );
    await rm(join(target, "locales", "messages", "extra.json"));
    await writeFile(
      join(target, "locales", "messages", "en.json"),
      JSON.stringify({ "policy.admin.title": "Policy" }),
    );
    expect((await validatePluginDirectory(target)).issues).toContainEqual(
      expect.objectContaining({ code: "missing-key" }),
    );
    await writeFile(
      join(target, "locales", "messages", "en.json"),
      JSON.stringify({ invalid: 42 }),
    );
    expect((await validatePluginDirectory(target)).issues).toContainEqual(
      expect.objectContaining({
        path: '$.localization.bundle["en"]',
        code: "invalid",
      }),
    );
    await rm(join(target, "locales", "messages", "en.json"));
    expect((await validatePluginDirectory(target)).issues).toContainEqual(
      expect.objectContaining({ code: "asset-read" }),
    );
    await rm(join(target, "locales", "messages"), { recursive: true });
    const external = join(parent, "external-messages");
    await mkdir(external);
    await writeFile(join(external, "en.json"), originalBundle);
    await symlink(external, join(target, "locales", "messages"));
    expect((await validatePluginDirectory(target)).issues).toContainEqual(
      expect.objectContaining({
        path: "$.localization.path",
        code: "asset-read",
      }),
    );
  });
  it("reports malformed and missing manifests", async () => {
    const root = await mkdtemp(join(tmpdir(), "opsrabbit-invalid-"));
    expect((await validatePluginDirectory(root)).issues[0]?.code).toBe(
      "manifest-read",
    );
    await writeFile(join(root, "opsrabbit.plugin.json"), "{");
    expect((await validatePluginDirectory(root)).issues[0]?.code).toBe(
      "manifest-read",
    );
  });

  it("checks a complete built plugin", async () => {
    expect(await checkPluginDirectory(await preparedPlugin())).toEqual([]);
  });

  it("reports missing build output and version mismatch", async () => {
    const parent = await mkdtemp(join(tmpdir(), "opsrabbit-unbuilt-"));
    const target = join(parent, "unbuilt");
    await createPlugin({
      name: "Unbuilt",
      starter: "basic-readonly",
      output: target,
    });
    const packagePath = join(target, "package.json");
    const packageJson = JSON.parse(
      await (await import("node:fs/promises")).readFile(packagePath, "utf8"),
    ) as Record<string, unknown>;
    await writeFile(
      packagePath,
      JSON.stringify({ ...packageJson, version: "9.9.9" }),
    );
    const codes = (await checkPluginDirectory(target)).map(({ code }) => code);
    expect(codes).toEqual(
      expect.arrayContaining(["missing-entry", "version-mismatch"]),
    );
  });

  it("rejects a symlinked compiled entry", async () => {
    const target = await preparedPlugin();
    const other = join(target, "other.js");
    await writeFile(other, "export default {}");
    await chmod(join(target, "dist", "index.js"), 0o644);
    await (
      await import("node:fs/promises")
    ).unlink(join(target, "dist", "index.js"));
    await symlink(other, join(target, "dist", "index.js"));
    expect(await checkPluginDirectory(target)).toContainEqual(
      expect.objectContaining({ code: "invalid-entry" }),
    );
  });

  it("distinguishes an entry load failure from missing build output", async () => {
    const target = await preparedPlugin();
    await writeFile(
      join(target, "dist", "index.js"),
      `throw new Error("entry setup failed");\n`,
    );
    expect(await checkPluginDirectory(target)).toContainEqual(
      expect.objectContaining({
        code: "entry-load",
        message: expect.stringContaining("entry setup failed"),
      }),
    );
  });

  it("reports missing release files and malformed package metadata", async () => {
    const target = await preparedPlugin();
    await rm(join(target, "README.md"));
    await writeFile(join(target, "package.json"), "{");
    const issues = await checkPluginDirectory(target);
    expect(issues).toContainEqual(
      expect.objectContaining({ code: "missing-file" }),
    );
    expect(issues).toContainEqual(
      expect.objectContaining({ code: "invalid-package" }),
    );
  });

  it("validates a referenced Forms starter-pack asset", async () => {
    const target = await preparedPlugin();
    const manifestPath = join(target, "opsrabbit.plugin.json");
    const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as Record<
      string,
      unknown
    >;
    await mkdir(join(target, "forms"));
    await writeFile(
      manifestPath,
      JSON.stringify({
        ...manifest,
        navigation: {
          kind: "forms_workspace",
          moduleKey: "quality",
          path: "/apps/quality",
          icon: "building",
          fallbackTitle: "Quality",
        },
        formStarterPack: {
          moduleKey: "quality",
          path: "./forms/quality.json",
        },
      }),
    );
    await writeFile(
      join(target, "forms", "quality.json"),
      JSON.stringify({ formatVersion: 1, moduleKey: "other", starters: [] }),
    );
    const issues = (await validatePluginDirectory(target)).issues;
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "required" }),
        expect.objectContaining({ code: "module-mismatch" }),
      ]),
    );
  });

  it("requires a workflow root declared by the referenced starter pack", async () => {
    const parent = await mkdtemp(join(tmpdir(), "opsrabbit-workflow-"));
    const target = join(parent, "workflow");
    await createPlugin({
      name: "Workflow",
      starter: "forms-workflow",
      output: target,
    });
    const manifestPath = join(target, "opsrabbit.plugin.json");
    const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as {
      navigation: { section: string; workflow: { rootStarterKey: string } };
    };
    expect(manifest.navigation.section).toBe("operations");
    manifest.navigation.workflow.rootStarterKey = "missing_root";
    await writeFile(manifestPath, JSON.stringify(manifest));
    expect((await validatePluginDirectory(target)).issues).toContainEqual(
      expect.objectContaining({
        code: "workflow-root-missing",
        path: "$.navigation.workflow.rootStarterKey",
      }),
    );
  });

  it("rejects missing, non-file, and oversized starter-pack assets", async () => {
    const target = await preparedPlugin();
    const manifestPath = join(target, "opsrabbit.plugin.json");
    const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as Record<
      string,
      unknown
    >;
    await writeFile(
      manifestPath,
      JSON.stringify({
        ...manifest,
        navigation: {
          kind: "forms_workspace",
          moduleKey: "quality",
          path: "/apps/quality",
          icon: "building",
          fallbackTitle: "Quality",
        },
        formStarterPack: {
          moduleKey: "quality",
          path: "./forms/quality.json",
        },
      }),
    );
    await mkdir(join(target, "forms"));
    expect((await validatePluginDirectory(target)).issues).toContainEqual(
      expect.objectContaining({ code: "asset-read" }),
    );
    const assetPath = join(target, "forms", "quality.json");
    await mkdir(assetPath);
    expect((await validatePluginDirectory(target)).issues).toContainEqual(
      expect.objectContaining({ code: "asset-type" }),
    );
    await rm(assetPath, { recursive: true });
    await writeFile(assetPath, "x".repeat(1024 * 1024 + 1));
    expect((await validatePluginDirectory(target)).issues).toContainEqual(
      expect.objectContaining({ code: "asset-size" }),
    );
  });

  it("validates referenced plugin-schema migration assets", async () => {
    const parent = await mkdtemp(join(tmpdir(), "opsrabbit-service-"));
    const target = join(parent, "service");
    await createPlugin({
      name: "Service",
      starter: "service-ingress",
      output: target,
    });
    expect((await validatePluginDirectory(target)).issues).toEqual([]);

    const migrations = join(target, "migrations", "sql");
    await writeFile(join(migrations, "notes.txt"), "not a migration");
    expect((await validatePluginDirectory(target)).issues).toContainEqual(
      expect.objectContaining({
        code: "asset-entry",
        path: "$.database.migrationsPath",
      }),
    );
    await rm(join(migrations, "notes.txt"));
    await writeFile(join(migrations, "meta", "_journal.json"), "not-json");
    expect((await validatePluginDirectory(target)).issues).toContainEqual(
      expect.objectContaining({ code: "journal-read" }),
    );
    await writeFile(
      join(migrations, "meta", "_journal.json"),
      JSON.stringify({ entries: "invalid" }),
    );
    expect((await validatePluginDirectory(target)).issues).toContainEqual(
      expect.objectContaining({ code: "journal-entries" }),
    );
    await writeFile(
      join(migrations, "meta", "_journal.json"),
      JSON.stringify({ entries: [{ tag: "../invalid" }] }),
    );
    expect((await validatePluginDirectory(target)).issues).toContainEqual(
      expect.objectContaining({ code: "journal-tag" }),
    );
    await writeFile(
      join(migrations, "meta", "_journal.json"),
      JSON.stringify({ entries: [{ tag: "0001_missing" }] }),
    );
    expect((await validatePluginDirectory(target)).issues).toContainEqual(
      expect.objectContaining({ code: "journal-files" }),
    );
    await rm(join(migrations, "0001_service_events.sql"));
    expect((await validatePluginDirectory(target)).issues).toContainEqual(
      expect.objectContaining({ code: "journal-files" }),
    );
  });

  it("validates referenced native workspace files", async () => {
    const target = await preparedPlugin();
    const manifestPath = join(target, "opsrabbit.plugin.json");
    const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as Record<
      string,
      unknown
    >;
    await writeFile(
      manifestPath,
      JSON.stringify({
        ...manifest,
        navigation: {
          kind: "forms_workspace",
          moduleKey: "quality",
          path: "/apps/quality",
          icon: "building",
          fallbackTitle: "Quality",
        },
        formStarterPack: {
          moduleKey: "quality",
          path: "./forms/quality.json",
        },
        frontend: {
          kind: "native_workspace",
          entry: "./dist/frontend.js",
          styles: ["./dist/frontend.css"],
          assets: ["./dist/assets/**"],
          sdkVersion: "1",
          mountIsolation: "shadow_dom",
          capabilities: ["forms.catalog.read"],
        },
      }),
    );
    expect((await validatePluginDirectory(target)).issues).toContainEqual(
      expect.objectContaining({ code: "asset-read" }),
    );
    await mkdir(join(target, "forms"));
    await writeFile(
      join(target, "forms", "quality.json"),
      JSON.stringify({
        formatVersion: 1,
        moduleKey: "quality",
        starters: [
          {
            starterKey: "quality_record",
            title: "Quality Record",
            description: "A quality record.",
            recordType: "quality_record",
            badge: "Quality",
            icon: "building",
            schema: {
              fields: [
                {
                  key: "summary",
                  label: "Summary",
                  type: "text",
                  required: true,
                },
              ],
              sections: [
                {
                  key: "main",
                  label: "Main",
                  fieldKeys: ["summary"],
                },
              ],
              actions: [{ key: "submit", label: "Submit", kind: "submit" }],
            },
            listConfig: {
              columns: [{ fieldKey: "summary", label: "Summary" }],
              defaultSort: "updated_at_desc",
            },
          },
        ],
      }),
    );
    await mkdir(join(target, "dist", "assets"));
    await writeFile(
      join(target, "dist", "frontend.js"),
      "export const mount = () => {};\n",
    );
    await writeFile(
      join(target, "dist", "frontend.css"),
      ":host { display: block; }\n",
    );
    await writeFile(join(target, "dist", "assets", "icon.svg"), "<svg/>\n");
    expect((await validatePluginDirectory(target)).issues).toEqual([]);
    await writeFile(
      join(target, "dist", "undeclared.js"),
      "export const unexpected = true;\n",
    );
    expect((await validatePluginDirectory(target)).issues).toContainEqual(
      expect.objectContaining({ code: "executable-undeclared" }),
    );
    await rm(join(target, "dist", "undeclared.js"));
    await writeFile(join(target, "dist", "assets", "bundle.js.map"), "{}\n");
    expect((await validatePluginDirectory(target)).issues).toContainEqual(
      expect.objectContaining({ code: "source-map" }),
    );
  });
});
