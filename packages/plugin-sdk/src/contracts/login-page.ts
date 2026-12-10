import type { LoginPluginBrokerV1 } from "./login-access.js";
/** Login is an optional surface on an ordinary plugin, not a separate plugin kind. */
export const LOGIN_PAGE_SCHEMA_VERSION = "1" as const;
export const LOGIN_PAGE_MINIMUM_OPSRABBIT_VERSION = "0.14.0" as const;

/** All paths are explicit public files: no workspace assets or settings are exposed. */
export interface PluginLoginPageV1 {
  /** Explicit renderer compatibility with this package's loginAccess provider. */
  accessProvider?: "self";
  schemaVersion: typeof LOGIN_PAGE_SCHEMA_VERSION;
  entry: `./dist/login/${string}.js`;
  styles: Array<`./dist/login/${string}.css`>;
  assets: Array<`./dist/login/${string}`>;
}

export type LoginFlowStateV1 =
  | "plugin_access_required"
  | "authentication_required"
  | "password_upgrade_required"
  | "acceptance_required"
  | "ready";

export interface LoginMethodV1 {
  /** Opaque host identifier; never interpret it as a URL. */
  id: string;
  kind: "password" | "social" | "enterprise_oidc";
  label: string;
}

export interface LoginPolicyDocumentV1 {
  id: string;
  version: string;
  title: string;
  /** Host-owned immutable plain-text snapshot of the published document. */
  text: string;
  sha256: string;
  /** Optional supplemental HTTPS link; not the canonical evidence. */
  url?: string;
}

export interface LoginPolicyV1 {
  revision: string;
  layout: "combined" | "separate";
  documents: LoginPolicyDocumentV1[];
}

export type LoginReadinessV1 =
  | { state: "acceptance_required"; policy: LoginPolicyV1 }
  | { state: Exclude<LoginFlowStateV1, "acceptance_required">; policy: null };

/** Safe host-normalized errors; never include raw provider or credential payloads. */
export interface LoginErrorV1 extends Error {
  code:
    | "invalid_credentials"
    | "password_login_locked"
    | "acceptance_revision_changed"
    | "unavailable";
}

export interface LoginAcceptanceRequestV1 {
  revision: string;
  /** Every required document must be explicitly accepted; host binds the user. */
  documents: Record<string, { version: string; accepted: true }>;
  locale: string;
}

/** No cookies, provider tokens, secrets, tenant roster or workspace broker. */
export interface OpsRabbitLoginContextV1 {
  readonly plugin?: LoginPluginBrokerV1;
  schemaVersion: typeof LOGIN_PAGE_SCHEMA_VERSION;
  locale: string;
  theme: "light" | "dark";
  methods: readonly LoginMethodV1[];
  lifecycle: { signal: AbortSignal };
  assets: { url(path: string): string };
  auth: {
    readiness(): Promise<LoginReadinessV1>;
    signInWithPassword(input: {
      email: string;
      password: string;
    }): Promise<LoginReadinessV1>;
    /** Host chooses/validates provider endpoints, callbacks and destination. */
    startSignIn(methodId: string): Promise<void>;
    accept(input: LoginAcceptanceRequestV1): Promise<LoginReadinessV1>;
    continue(): Promise<void>;
    signOut(): Promise<void>;
  };
}

export interface OpsRabbitLoginModuleV1 {
  mount(
    target: HTMLElement,
    context: OpsRabbitLoginContextV1,
  ): void | { destroy(): void };
}
