/** Executable reference; this mock has no external service or credentials. */
import { definePlugin } from "../dist/index.js";
export default definePlugin({
  loginAccess: {
    async checkAccess(context) {
      return { allowed: context.settings.reference_access_allowed === true };
    },
    async invoke(operation, input, context) {
      if (context.signal.aborted) throw new Error("cancelled");
      if (operation === "policy")
        return {
          status: 200,
          body: {
            title: "Synthetic policy",
            version: "1",
            text: "Example only.",
          },
        };
      if (operation === "record")
        return { status: 409, body: { code: "reference_policy_changed" } };
      return { status: 404, body: { code: "unknown_operation" } };
    },
  },
});
