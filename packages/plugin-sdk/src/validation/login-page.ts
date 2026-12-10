import type {
  LoginAcceptanceRequestV1,
  PluginLoginPageV1,
} from "../contracts/login-page.js";
import type { ValidationIssue } from "../contracts/errors.js";
import type { ValidationResult } from "./manifest.js";

/** Shared with the published schema; public login files stay in their own subtree. */
export const LOGIN_ASSET_PATTERN =
  "^\\./dist/login/(?!.*\\.\\.)(?:[A-Za-z0-9_-][A-Za-z0-9._-]*/)*[A-Za-z0-9_-][A-Za-z0-9._-]*\\.(?:js|css|png|jpg|jpeg|webp|svg|woff2)(?![\\s\\S])";
const assetPattern = new RegExp(LOGIN_ASSET_PATTERN, "u");
const identifier = /^[A-Za-z0-9_-]{1,128}(?![\s\S])/u;

export function validateLoginPageV1(
  input: unknown,
): ValidationResult<PluginLoginPageV1> {
  const issues: ValidationIssue[] = [];
  if (
    !object(
      input,
      [
        "schemaVersion",
        "entry",
        "styles",
        "assets",
        ...(input &&
        typeof input === "object" &&
        Object.hasOwn(input, "accessProvider")
          ? ["accessProvider"]
          : []),
      ],
      issues,
    )
  )
    return { ok: false, issues };
  if (Object.hasOwn(input, "accessProvider") && input.accessProvider !== "self")
    invalid(issues, "$.accessProvider");
  if (input.schemaVersion !== "1") invalid(issues, "$.schemaVersion");
  if (
    !asset(input.entry, ".js") ||
    (typeof input.entry === "string" &&
      input.entry.toLowerCase().startsWith("./dist/login/assets/"))
  )
    invalid(issues, "$.entry");
  for (const [key, extension, limit] of [
    ["styles", ".css", 8],
    ["assets", "", 64],
  ] as const) {
    const values = input[key];
    if (
      !Array.isArray(values) ||
      values.length > limit ||
      new Set(values).size !== values.length ||
      values.some(
        (value) =>
          !asset(value, extension) ||
          (key === "assets"
            ? !value.startsWith("./dist/login/assets/")
            : value.toLowerCase().startsWith("./dist/login/assets/")),
      )
    )
      invalid(issues, `$.${key}`);
  }
  if (Array.isArray(input.styles) && Array.isArray(input.assets)) {
    const all = [input.entry, ...input.styles, ...input.assets];
    if (new Set(all).size !== all.length) invalid(issues, "$.assets");
  }
  return {
    ok: issues.length === 0,
    ...(issues.length === 0
      ? { value: input as unknown as PluginLoginPageV1 }
      : {}),
    issues,
  };
}

export function validateLoginAcceptanceRequestV1(
  input: unknown,
): ValidationResult<LoginAcceptanceRequestV1> {
  const issues: ValidationIssue[] = [];
  if (!object(input, ["revision", "documents", "locale"], issues))
    return { ok: false, issues };
  if (typeof input.revision !== "string" || !identifier.test(input.revision))
    invalid(issues, "$.revision");
  if (
    typeof input.locale !== "string" ||
    !/^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8}){0,4}(?![\s\S])/u.test(input.locale)
  )
    invalid(issues, "$.locale");
  if (
    typeof input.documents !== "object" ||
    input.documents === null ||
    Array.isArray(input.documents)
  ) {
    invalid(issues, "$.documents");
  } else {
    const docs = input.documents as Record<string, unknown>;
    const keys = Object.keys(docs);
    if (
      keys.length < 1 ||
      keys.length > 8 ||
      !object(docs, keys, issues, "$.documents")
    )
      invalid(issues, "$.documents");
    else
      for (const id of keys) {
        const path = `$.documents.${id}`;
        if (!identifier.test(id)) invalid(issues, path);
        const doc = docs[id];
        if (!object(doc, ["version", "accepted"], issues, path)) continue;
        if (typeof doc.version !== "string" || !identifier.test(doc.version))
          invalid(issues, `${path}.version`);
        if (doc.accepted !== true) invalid(issues, `${path}.accepted`);
      }
  }
  return {
    ok: issues.length === 0,
    ...(issues.length === 0
      ? { value: input as unknown as LoginAcceptanceRequestV1 }
      : {}),
    issues,
  };
}

/** Reject missing, undeclared and oversized public files before activation. */
export function validateLoginPageInventoryV1(
  page: PluginLoginPageV1,
  inventory: readonly { path: string; bytes: number }[],
): ValidationIssue[] {
  const issues = validateLoginPageV1(page).issues;
  if (issues.length) return issues;
  const declared = new Set(
    [page.entry, ...page.styles, ...page.assets].map((path) => path.slice(2)),
  );
  if (
    inventory.length !== declared.size ||
    inventory.some((file) => !declared.has(file.path))
  )
    invalid(issues, "$.inventory");
  let total = 0;
  for (const path of [page.entry, ...page.styles, ...page.assets]) {
    const matches = inventory.filter((file) => file.path === path.slice(2));
    const file = matches[0];
    if (
      matches.length !== 1 ||
      !file ||
      !Number.isSafeInteger(file.bytes) ||
      file.bytes <= 0 ||
      file.bytes > 1_048_576
    )
      invalid(issues, path);
    else total += file.bytes;
  }
  if (total > 4_194_304) invalid(issues, "$.assets");
  return issues;
}

function asset(value: unknown, extension: string): value is string {
  return (
    typeof value === "string" &&
    value.length <= 240 &&
    assetPattern.test(value) &&
    value.endsWith(extension)
  );
}
function invalid(issues: ValidationIssue[], path: string): void {
  issues.push({
    path,
    code: "invalid",
    message: "Invalid login-page contract.",
  });
}
function object(
  value: unknown,
  keys: readonly string[],
  issues: ValidationIssue[],
  path = "$",
): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    invalid(issues, path);
    return false;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) {
    invalid(issues, path);
    return false;
  }
  const own = Reflect.ownKeys(value);
  if (own.length !== keys.length) invalid(issues, path);
  for (const key of own) {
    if (typeof key !== "string" || !keys.includes(key)) {
      invalid(issues, path);
      return false;
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !("value" in descriptor) || !descriptor.enumerable) {
      invalid(issues, path);
      return false;
    }
  }
  return true;
}
