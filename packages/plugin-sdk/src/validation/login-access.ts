import type {
  PluginLoginAccessV1,
  LoginAccessResultV1,
  LoginOperationResultV1,
} from "../contracts/login-access.js";
import type { ValidationResult } from "./manifest.js";
const operation = /^[a-z][a-z0-9-]{0,63}(?![\s\S])/u;
function plain(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    [Object.prototype, null].includes(Object.getPrototypeOf(value)) &&
    Reflect.ownKeys(value).length === Object.keys(value).length &&
    Object.values(Object.getOwnPropertyDescriptors(value)).every(
      (descriptor) =>
        descriptor.enumerable && Object.hasOwn(descriptor, "value"),
    )
  );
}
function result<T>(input: unknown, valid: boolean): ValidationResult<T> {
  return valid
    ? { ok: true, value: input as T, issues: [] }
    : {
        ok: false,
        issues: [
          {
            path: "$",
            code: "invalid",
            message: "Invalid login access contract.",
          },
        ],
      };
}
export function validateLoginAccessV1(
  input: unknown,
): ValidationResult<PluginLoginAccessV1> {
  return result(
    input,
    plain(input) &&
      (Object.keys(input).length === 2 ||
        (Object.keys(input).length === 3 &&
          typeof input.trustedProxyNetworksSetting === "string" &&
          /^[a-z][a-z0-9_]{0,127}(?![\s\S])/u.test(
            input.trustedProxyNetworksSetting,
          ))) &&
      input.schemaVersion === "1" &&
      Array.isArray(input.operations) &&
      Reflect.ownKeys(input.operations).length ===
        input.operations.length + 1 &&
      input.operations.length > 0 &&
      input.operations.length <= 16 &&
      new Set(input.operations).size === input.operations.length &&
      input.operations.every((v) => typeof v === "string" && operation.test(v)),
  );
}
export function validateLoginAccessResultV1(
  input: unknown,
): ValidationResult<LoginAccessResultV1> {
  return result(
    input,
    plain(input) &&
      Object.keys(input).length === 1 &&
      typeof input.allowed === "boolean",
  );
}
export function validateLoginOperationResultV1(
  input: unknown,
): ValidationResult<LoginOperationResultV1> {
  let valid: boolean;
  try {
    valid =
      plain(input) &&
      Object.keys(input).length === 2 &&
      [200, 400, 404, 409, 422, 429, 502, 503].includes(
        input.status as number,
      ) &&
      Object.hasOwn(input, "body") &&
      json(input.body, 0) &&
      new TextEncoder().encode(JSON.stringify(input.body)).byteLength <= 524288;
  } catch {
    valid = false;
  }
  return result(input, valid);
}
function json(value: unknown, depth: number): boolean {
  if (depth > 24) return false;
  if (value === null || typeof value === "string" || typeof value === "boolean")
    return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value))
    return (
      Reflect.ownKeys(value).length === value.length + 1 &&
      value.every((v) => json(v, depth + 1))
    );
  return plain(value) && Object.values(value).every((v) => json(v, depth + 1));
}
