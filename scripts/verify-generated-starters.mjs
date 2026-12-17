import { execFileSync } from "node:child_process";
import {
  access,
  mkdtemp,
  mkdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const vitestArgs = ["--", "--testTimeout=120000", "--hookTimeout=120000"];
const root = resolve(import.meta.dirname, "..");
const temporaryRoot = await mkdtemp(join(tmpdir(), "opsrabbit-starters-"));
const tarballDirectory = join(temporaryRoot, "packages");
const starterIds = [
  "basic-readonly",
  "operational-action",
  "scheduled-tenant-job",
  "database-tenant-records",
  "forms-workflow",
  "forms-insights",
  "service-ingress",
  "knowledge-publisher",
  "knowledge-email-processor",
  "connection-knowledge-review",
  "native-workspace",
  "interaction-policy",
  "structured-classification",
  "agent-run",
  "document-capture",
];
await mkdir(tarballDirectory);
execFileSync("node", ["scripts/verify-login-page-consumer.mjs"], {
  cwd: root,
  stdio: "inherit",
});
execFileSync("node", ["scripts/verify-channel-approval-consumer.mjs"], {
  cwd: root,
  stdio: "inherit",
});
execFileSync("node", ["scripts/verify-resource-workspace-consumer.mjs"], {
  cwd: root,
  stdio: "inherit",
});
execFileSync("node", ["scripts/verify-inbound-lifecycle-consumer.mjs"], {
  cwd: root,
  stdio: "inherit",
});
execFileSync("node", ["scripts/verify-channel-messaging-consumer.mjs"], {
  cwd: root,
  stdio: "inherit",
});
execFileSync("node", ["scripts/verify-chat-turn-records-consumer.mjs"], {
  cwd: root,
  stdio: "inherit",
});
execFileSync("node", ["scripts/verify-tenant-provisioning-consumer.mjs"], {
  cwd: root,
  stdio: "inherit",
});
execFileSync(
  "node",
  ["scripts/verify-embedded-identity-assertion-consumer.mjs"],
  {
    cwd: root,
    stdio: "inherit",
  },
);
execFileSync(
  "node",
  ["scripts/verify-workspace-session-identity-consumer.mjs"],
  {
    cwd: root,
    stdio: "inherit",
  },
);

try {
  const sdk = pack("packages/plugin-sdk");
  const cli = pack("packages/create-plugin");
  for (const starter of starterIds) {
    const target = join(temporaryRoot, starter);
    run(
      "node",
      [
        "packages/create-plugin/dist/cli.js",
        "create",
        `Reference ${starter}`,
        "--starter",
        starter,
        "--output",
        target,
      ],
      root,
    );
    const packagePath = join(target, "package.json");
    const manifest = JSON.parse(await readFile(packagePath, "utf8"));
    manifest.dependencies["@opsrabbit/plugin-sdk"] = `file:${sdk}`;
    manifest.devDependencies["@opsrabbit/create-plugin"] = `file:${cli}`;
    await writeFile(packagePath, `${JSON.stringify(manifest, null, 2)}\n`);
    run(
      "npm",
      ["install", "--ignore-scripts", "--no-audit", "--no-fund"],
      target,
    );
    for (const script of [
      "check",
      "test:coverage",
      "build",
      "plugin:check",
      "plugin:pack",
      "plugin:release",
    ]) {
      run(
        "npm",
        ["run", script, ...(script === "test:coverage" ? vitestArgs : [])],
        target,
      );
    }
    const pluginManifest = JSON.parse(
      await readFile(join(target, "opsrabbit.plugin.json"), "utf8"),
    );
    await access(
      join(
        target,
        "release",
        `${pluginManifest.id}-${pluginManifest.version}.zip`,
      ),
    );
    for (const suffix of ["zip", "zip.sha256", "spdx.json", "release.json"])
      await access(
        join(
          target,
          "release-assets",
          `${pluginManifest.id}-${pluginManifest.version}.${suffix}`,
        ),
      );
    if (starter === "basic-readonly") await verifyTutorial(target);
  }
} finally {
  await rm(temporaryRoot, { recursive: true, force: true });
}

process.stdout.write(
  "All generated starters pass clean-consumer verification.\n",
);

function pack(directory) {
  const result = JSON.parse(
    execFileSync(
      "pnpm",
      [
        "--dir",
        directory,
        "pack",
        "--pack-destination",
        tarballDirectory,
        "--json",
      ],
      {
        cwd: root,
        encoding: "utf8",
      },
    ),
  );
  return result.filename;
}

function run(command, args, cwd) {
  execFileSync(command, args, { cwd, stdio: "inherit" });
}

// Exercise the edits after verifying the unchanged starter. Never run shell
// commands extracted from Markdown.
async function verifyTutorial(target) {
  const guide = await readFile(join(root, "docs/first-plugin.md"), "utf8");
  const readme = await readFile(join(root, "README.md"), "utf8");
  const setup =
    /^npm exec --yes --package=@opsrabbit\/create-plugin@\d+\.\d+\.\d+ -- opsrabbit-plugin create status-lab --starter basic-readonly\ncd status-lab\nnpm install$/m;
  const instructions = guide.match(setup)?.[0];
  if (!instructions || readme.match(setup)?.[0] !== instructions)
    throw new Error(
      "Check the documented npm generator command and working directory",
    );
  const snippets = [...guide.matchAll(/```ts\n([\s\S]*?)\n```/g)];
  if (snippets.length !== 2) throw new Error("Expected tutorial test and edit");
  const source = join(target, "src/index.ts");
  const before = await readFile(source, "utf8");
  const original = "const service = input.service ?? 'all';";
  if (!guide.includes(original) || !before.includes(original))
    throw new Error("Tutorial edit no longer matches basic-readonly");
  await writeFile(join(target, "test/service.test.ts"), snippets[0][1], {
    flag: "wx",
  });
  await writeFile(
    source,
    before.replace(original, () => snippets[1][1]),
  );
  run("npm", ["run", "check"], target);
  run("npm", ["run", "test:coverage", ...vitestArgs], target);
  run("npm", ["run", "build"], target);
  run("npm", ["run", "plugin:check"], target);
  run("npm", ["run", "plugin:pack"], target);
}
