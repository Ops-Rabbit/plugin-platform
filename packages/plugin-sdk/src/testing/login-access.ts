import type {
  PluginLoginAccessV1,
  PluginLoginAccessDefinitionV1,
  PluginLoginAccessContextV1,
  LoginPluginBrokerV1,
} from "../contracts/login-access.js";
import {
  validateLoginAccessV1,
  validateLoginAccessResultV1,
  validateLoginOperationResultV1,
} from "../validation/login-access.js";
/** Isolated test broker. It grants no real authentication, settings or provider approval. */
export function createTestLoginAccessV1(
  declaration: PluginLoginAccessV1,
  definition: PluginLoginAccessDefinitionV1,
  context: PluginLoginAccessContextV1,
): LoginPluginBrokerV1 & { checkAccess(): Promise<boolean> } {
  if (!validateLoginAccessV1(declaration).ok)
    throw new Error("Invalid login access declaration.");
  const active = () => {
    if (
      context.signal.aborted ||
      context.actor.kind !== "user" ||
      !context.actor.id
    )
      throw new Error("Interactive login actor required.");
  };
  return {
    async invoke(operation, input = null) {
      active();
      if (!declaration.operations.includes(operation))
        throw new Error("Undeclared login operation.");
      const parsed = validateLoginOperationResultV1(
        await definition.invoke(operation, input, context),
      );
      active();
      if (!parsed.ok || !parsed.value)
        throw new Error("Invalid login operation result.");
      return parsed.value;
    },
    async checkAccess() {
      active();
      const parsed = validateLoginAccessResultV1(
        await definition.checkAccess(context),
      );
      active();
      if (!parsed.ok || !parsed.value)
        throw new Error("Invalid login access result.");
      return parsed.value.allowed;
    },
  };
}
