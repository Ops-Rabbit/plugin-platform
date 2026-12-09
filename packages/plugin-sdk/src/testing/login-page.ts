import type {
  LoginPolicyV1,
  LoginReadinessV1,
  OpsRabbitLoginContextV1,
} from "../contracts/login-page.js";
import { validateLoginAcceptanceRequestV1 } from "../validation/login-page.js";

/** In-memory UI test fake. It grants no real authentication or consent authority. */
export function createTestLoginAuthV1(
  options: {
    authenticated?: boolean;
    policy?: LoginPolicyV1;
    signal?: AbortSignal;
  } = {},
): OpsRabbitLoginContextV1["auth"] {
  let authenticated = options.authenticated ?? false;
  let accepted = false;
  const policy = options.policy ? structuredClone(options.policy) : null;
  function active(): void {
    if (options.signal?.aborted) throw new Error("login_disposed");
  }
  function readiness(): LoginReadinessV1 {
    active();
    if (!authenticated)
      return { state: "authentication_required", policy: null };
    if (policy && !accepted)
      return { state: "acceptance_required", policy: structuredClone(policy) };
    return { state: "ready", policy: null };
  }
  return {
    async readiness() {
      return readiness();
    },
    async signInWithPassword(input) {
      active();
      if (!input.email || !input.password)
        throw new Error("invalid_credentials");
      authenticated = true;
      return readiness();
    },
    async startSignIn() {
      active();
      throw new Error("test_provider_redirect_required");
    },
    async accept(input) {
      active();
      if (!authenticated) throw new Error("authentication_required");
      const validated = validateLoginAcceptanceRequestV1(input);
      if (
        !validated.ok ||
        !policy ||
        input.revision !== policy.revision ||
        Object.keys(input.documents).length !== policy.documents.length ||
        policy.documents.some(
          (doc) => input.documents[doc.id]?.version !== doc.version,
        )
      )
        throw new Error("invalid_acceptance");
      accepted = true;
      return readiness();
    },
    async continue() {
      if (readiness().state !== "ready") throw new Error("login_restricted");
    },
    async signOut() {
      active();
      authenticated = false;
      accepted = false;
    },
  };
}
