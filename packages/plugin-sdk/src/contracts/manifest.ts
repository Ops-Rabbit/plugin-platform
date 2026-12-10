import type { PluginLoginAccessV1 } from "./login-access.js";
import type { PluginLoginPageV1 } from "./login-page.js";
import type { PluginDeclaredCapabilities } from "./capabilities.js";
import type { PluginFormStarterPackReference } from "./forms.js";
import type { PluginNativeWorkspace } from "./frontend.js";
import type {
  DeploymentAdminWorkspaceV1,
  PluginLocalizationV1,
} from "./interaction-policy.js";

export const PLUGIN_API_VERSION = "1.0" as const;

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue =
  JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export type PluginSetting = {
  key: string;
  label: string;
  type:
    | "string"
    | "number"
    | "boolean"
    | "select"
    | "string_list"
    | "secret"
    | "json";
  description?: string;
  required?: boolean;
  default?: JsonValue;
  options?: string[];
  minimum?: number;
  maximum?: number;
};

export const PLUGIN_NAVIGATION_ICONS = [
  "activity",
  "alert_triangle",
  "bar_chart",
  "book_open",
  "check",
  "headset",
  "building",
  "mail",
  "message_square",
  "receipt",
  "search",
  "shield_check",
  "siren",
  "variable",
  "waves",
] as const;
export type PluginNavigationIcon = (typeof PLUGIN_NAVIGATION_ICONS)[number];

export const PLUGIN_NAVIGATION_SECTIONS = [
  "primary",
  "operations",
  "control",
  "platform",
] as const;
export type PluginNavigationSection =
  (typeof PLUGIN_NAVIGATION_SECTIONS)[number];

export type PluginFormsWorkspaceNavigation = {
  kind: "forms_workspace";
  moduleKey: string;
  path: `/apps/${string}`;
  icon: PluginNavigationIcon;
  fallbackTitle: string;
  /** Presentation only; defaults to primary. Does not grant resource access. */
  section?: PluginNavigationSection;
  /** Tenant-admin-only navigation and workspace viewing; defaults to false. */
  adminOnly?: boolean;
  titleSetting?: string;
  iconSetting?: string;
  order?: number;
  workflow?: PluginFormsWorkflowNavigation;
};

/** A specialist workspace backed by plugin-owned resources, not ordinary Forms. */
export type PluginStandaloneWorkspaceNavigation = Omit<
  PluginFormsWorkspaceNavigation,
  "kind" | "workflow"
> & { kind: "plugin_workspace"; workflow?: never };
export type PluginWorkspaceNavigation =
  PluginFormsWorkspaceNavigation | PluginStandaloneWorkspaceNavigation;

export interface PluginFormsWorkflowNavigation {
  rootStarterKey: string;
  stageModelSetting: string;
  recordNumber?: {
    prefixSetting: string;
    digitsSetting: string;
  };
}

export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  description: string;
  apiVersion: typeof PLUGIN_API_VERSION;
  main: string;
  minimumOpsRabbitVersion?: string;
  publisher?: { name: string; url?: string };
  requiredEntitlements?: string[];
  database?: {
    migrationsPath: `./migrations/${string}`;
  };
  dataInsight?: {
    catalogRoute: `/${string}`;
    templatesRoute?: `/${string}`;
    pluginQueryAction?: string;
    workspace?: {
      enabledSetting?: string;
      placement: "tab" | "menu";
      defaultTemplateId: string;
      defaultTab?: "records" | "insights";
      allowUserDefault?: boolean;
    };
  };
  settings?: PluginSetting[];
  navigation?: PluginWorkspaceNavigation;
  frontend?: PluginNativeWorkspace;
  loginPage?: PluginLoginPageV1;
  loginAccess?: PluginLoginAccessV1;
  adminWorkspace?: DeploymentAdminWorkspaceV1;
  localization?: PluginLocalizationV1;
  formStarterPack?: PluginFormStarterPackReference;
  capabilities: PluginDeclaredCapabilities;
}
