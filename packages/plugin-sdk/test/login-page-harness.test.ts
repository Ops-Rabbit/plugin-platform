import { expect, it } from "vitest";
import { createTestLoginAuthV1 } from "../src/testing/index.js";

it("models authentication, acceptance and disposal without a token or durable store", async () => {
  const controller = new AbortController();
  const policy = {
    revision: "r1",
    layout: "combined" as const,
    documents: [
      {
        id: "terms",
        version: "v1",
        title: "Terms",
        text: "Terms",
        sha256: "a".repeat(64),
      },
    ],
  };
  const input = {
    revision: "r1",
    locale: "en",
    documents: { terms: { version: "v1", accepted: true as const } },
  };
  const auth = createTestLoginAuthV1({ policy, signal: controller.signal });
  expect((await auth.readiness()).state).toBe("authentication_required");
  await expect(auth.accept(input)).rejects.toThrow("authentication_required");
  await expect(auth.continue()).rejects.toThrow("login_restricted");
  await expect(
    auth.signInWithPassword({ email: "", password: "" }),
  ).rejects.toThrow("invalid_credentials");
  expect(
    (
      await auth.signInWithPassword({
        email: "user@example.test",
        password: "test",
      })
    ).state,
  ).toBe("acceptance_required");
  await expect(auth.accept({ ...input, revision: "old" })).rejects.toThrow(
    "invalid_acceptance",
  );
  await expect(
    auth.accept({
      ...input,
      documents: { terms: { ...input.documents.terms, version: "old" } },
    }),
  ).rejects.toThrow("invalid_acceptance");
  await expect(auth.accept({ ...input, documents: {} })).rejects.toThrow(
    "invalid_acceptance",
  );
  expect((await auth.accept(input)).state).toBe("ready");
  await expect(auth.continue()).resolves.toBeUndefined();
  await auth.signOut();
  expect(
    (
      await auth.signInWithPassword({
        email: "other@example.test",
        password: "test",
      })
    ).state,
  ).toBe("acceptance_required");
  await auth.signOut();
  expect((await auth.readiness()).state).toBe("authentication_required");
  await expect(auth.startSignIn("social")).rejects.toThrow(
    "test_provider_redirect_required",
  );
  controller.abort();
  await expect(auth.readiness()).rejects.toThrow("login_disposed");
  const basic = createTestLoginAuthV1({ authenticated: true });
  expect(await basic.readiness()).toEqual({ state: "ready", policy: null });
  await expect(basic.accept(input)).rejects.toThrow("invalid_acceptance");
  expect((await createTestLoginAuthV1().readiness()).state).toBe(
    "authentication_required",
  );
});
