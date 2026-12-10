import type { JsonValue } from "./manifest.js";
/** Deployment-scoped, separately approved access provider; independent of renderer enablement. */
export interface PluginLoginAccessV1 {
  schemaVersion: "1";
  operations: string[];
  /** Optional deployment string_list setting naming explicitly trusted proxy CIDRs. */
  trustedProxyNetworksSetting?: string;
}
export interface PluginLoginAccessContextV1 {
  readonly actor: { readonly kind: "user"; readonly id: string };
  /** Deployment configuration; never exposed to the browser. Includes resolved secret settings. */
  readonly settings: Readonly<Record<string, JsonValue>>;
  readonly signal: AbortSignal;
  readonly request: {
    readonly ipAddress: string | null;
    readonly userAgent: string | null;
  };
}
export interface LoginAccessResultV1 {
  allowed: boolean;
}
export interface LoginOperationResultV1 {
  status: 200 | 400 | 404 | 409 | 422 | 429 | 502 | 503;
  body: JsonValue;
}
export interface PluginLoginAccessDefinitionV1 {
  checkAccess(
    context: PluginLoginAccessContextV1,
  ): Promise<LoginAccessResultV1>;
  invoke(
    operation: string,
    input: JsonValue,
    context: PluginLoginAccessContextV1,
  ): Promise<LoginOperationResultV1>;
}
export interface LoginPluginBrokerV1 {
  /** Only operations declared by the separately approved provider; host binds identity and scope. */
  invoke(operation: string, input?: JsonValue): Promise<LoginOperationResultV1>;
}
