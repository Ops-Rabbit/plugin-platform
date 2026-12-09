import { describe, expect, it, vi } from "vitest";
import { mount } from "../reference/login-page.mjs";

function fixture(readiness, locale = "en") {
  const element = (tag) => ({
    tag,
    children: [],
    value: "",
    checked: false,
    disabled: false,
    append(...children) {
      this.children.push(...children);
    },
    replaceChildren(...children) {
      this.children = children;
    },
    setAttribute() {},
  });
  const target = element("div");
  target.ownerDocument = {
    createElement: element,
    createTextNode: (text) => text,
  };
  const controller = new globalThis.AbortController();
  const context = {
    locale,
    lifecycle: { signal: controller.signal },
    methods: [
      { id: "email", kind: "password", label: "Password" },
      { id: "google", kind: "social", label: "Google" },
    ],
    auth: {
      readiness: vi.fn(async () => readiness),
      signInWithPassword: vi.fn(async () => ({ state: "ready", policy: null })),
      startSignIn: vi.fn(async () => {}),
      accept: vi.fn(async () => ({ state: "ready", policy: null })),
      continue: vi.fn(async () => {}),
      signOut: vi.fn(async () => {}),
    },
  };
  const mounted = mount(target, context);
  const all = () => {
    const nodes = [];
    const visit = (node) => {
      if (!node || typeof node !== "object") return;
      nodes.push(node);
      node.children?.forEach(visit);
    };
    visit(target);
    return nodes;
  };
  return { target, context, controller, mounted, all };
}
const settle = async () => {
  for (let i = 0; i < 12; i++) await Promise.resolve();
};
const policy = {
  revision: "r1",
  layout: "separate",
  documents: [
    {
      id: "terms",
      version: "v1",
      title: "Terms",
      text: "<script>plain text</script>",
      sha256: "a".repeat(64),
    },
  ],
};

describe("login reference", () => {
  it.each(["abort", "destroy"])(
    "does not chain broker calls after pending operations and %s",
    async (mode) => {
      const consent = fixture({ state: "acceptance_required", policy });
      await settle();
      let finishAcceptance;
      consent.context.auth.accept.mockImplementation(
        () =>
          new Promise((resolve) => {
            finishAcceptance = resolve;
          }),
      );
      consent.all().find((node) => node.type === "checkbox").checked = true;
      consent
        .all()
        .find((node) => node.textContent === "Accept and continue")
        .onclick();
      await settle();
      expect(consent.context.auth.accept).toHaveBeenCalledOnce();
      if (mode === "abort") consent.controller.abort();
      else consent.mounted.destroy();
      finishAcceptance({ state: "ready", policy: null });
      await settle();
      expect(consent.context.auth.continue).not.toHaveBeenCalled();

      const password = fixture({
        state: "authentication_required",
        policy: null,
      });
      await settle();
      let finishPassword;
      password.context.auth.signInWithPassword.mockImplementation(
        () =>
          new Promise((resolve) => {
            finishPassword = resolve;
          }),
      );
      const form = password.all().find((node) => node.tag === "form");
      form.children[0].value = "fixture@example.test";
      form.children[1].value = "test";
      form.onsubmit({ preventDefault() {} });
      await settle();
      expect(password.context.auth.signInWithPassword).toHaveBeenCalledOnce();
      if (mode === "abort") password.controller.abort();
      else password.mounted.destroy();
      finishPassword({ state: "ready", policy: null });
      await settle();
      expect(password.context.auth.readiness).toHaveBeenCalledOnce();
    },
  );

  it("reloads a changed policy with unchecked controls", async () => {
    const f = fixture({ state: "acceptance_required", policy });
    await settle();
    f.all().find((node) => node.type === "checkbox").checked = true;
    f.context.auth.accept.mockRejectedValueOnce(
      Object.assign(new Error("stale"), {
        code: "acceptance_revision_changed",
      }),
    );
    f.context.auth.readiness.mockResolvedValue({
      state: "acceptance_required",
      policy: { ...policy, revision: "r2" },
    });
    f.all()
      .find((node) => node.textContent === "Accept and continue")
      .onclick();
    await settle();
    expect(f.all().find((node) => node.type === "checkbox").checked).toBe(
      false,
    );
    expect(f.context.auth.continue).not.toHaveBeenCalled();
  });
  it("shows administrator-reset guidance for a permanent password lock", async () => {
    const f = fixture({ state: "authentication_required", policy: null });
    await settle();
    f.context.auth.signInWithPassword.mockRejectedValue(
      Object.assign(new Error("private"), { code: "password_login_locked" }),
    );
    const form = f.all().find((node) => node.tag === "form");
    form.children[0].value = "user@example.test";
    form.children[1].value = "test";
    form.onsubmit({ preventDefault() {} });
    await settle();
    expect(f.target.children[1].textContent).toBe(
      "Password sign-in is locked. Contact an administrator to reset your password.",
    );
    expect(form.children[2].disabled).toBe(true);
    form.onsubmit({ preventDefault() {} });
    await settle();
    expect(f.context.auth.signInWithPassword).toHaveBeenCalledOnce();
    form.children[0].value = "other@example.test";
    form.children[0].oninput();
    expect(form.children[2].disabled).toBe(false);
  });

  it("uses host-discovered methods and clears the password before dispatch", async () => {
    const f = fixture({ state: "authentication_required", policy: null });
    await settle();
    const form = f.all().find((node) => node.tag === "form");
    const [email, password] = form.children;
    email.value = "user@example.test";
    password.value = "private-password";
    let sent;
    f.context.auth.signInWithPassword.mockImplementation(async (input) => {
      expect(password.value).toBe("");
      sent = { ...input };
      f.context.auth.readiness.mockResolvedValue({
        state: "ready",
        policy: null,
      });
    });
    form.onsubmit({ preventDefault() {} });
    await settle();
    expect(sent).toEqual({
      email: "user@example.test",
      password: "private-password",
    });
    expect(f.context.auth.continue).toHaveBeenCalledOnce();
    f.mounted.destroy();
    expect(f.target.children).toEqual([]);
  });
  it("starts social login by opaque id and blocks duplicate work", async () => {
    const f = fixture({ state: "authentication_required", policy: null });
    await settle();
    const button = f.all().find((node) => node.textContent === "Google");
    button.onclick();
    button.onclick();
    await settle();
    expect(f.context.auth.startSignIn).toHaveBeenCalledExactlyOnceWith(
      "google",
    );
  });
  it.each(["combined", "separate"])(
    "requires unchecked %s acceptance after authentication",
    async (layout) => {
      const f = fixture({
        state: "acceptance_required",
        policy: { ...policy, layout },
      });
      await settle();
      const check = f.all().find((node) => node.type === "checkbox");
      const accept = f
        .all()
        .find((node) => node.textContent === "Accept and continue");
      expect(check.checked).toBe(false);
      expect(f.all().find((node) => node.tag === "pre").textContent).toBe(
        policy.documents[0].text,
      );
      accept.onclick();
      await settle();
      expect(f.context.auth.accept).not.toHaveBeenCalled();
      check.checked = true;
      accept.onclick();
      await settle();
      expect(f.context.auth.accept).toHaveBeenCalledExactlyOnceWith({
        revision: "r1",
        locale: "en",
        documents: { terms: { version: "v1", accepted: true } },
      });
      expect(f.context.auth.continue).toHaveBeenCalledOnce();
      f.all()
        .find((node) => node.textContent === "Sign out")
        .onclick();
      await settle();
      expect(f.context.auth.signOut).toHaveBeenCalledOnce();
    },
  );
  it("handles a host error without exposing provider/credential error details", async () => {
    const f = fixture({ state: "authentication_required", policy: null }, "es");
    await settle();
    f.context.auth.startSignIn.mockRejectedValue(
      new Error("sensitive provider error"),
    );
    f.all()
      .find((node) => node.textContent === "Google")
      .onclick();
    await settle();
    expect(f.target.children[1].textContent).toBe(
      "No se pudo completar la solicitud. Vuelve a intentarlo.",
    );
  });
  it("does not render a delayed result after disposal or cancellation", async () => {
    const f = fixture({ state: "authentication_required", policy: null });
    f.mounted.destroy();
    await settle();
    expect(f.target.children).toEqual([]);
    const g = fixture({ state: "authentication_required", policy: null });
    g.controller.abort();
    await settle();
    expect(g.all().some((node) => node.tag === "form")).toBe(false);
  });
  it("delegates password upgrade to the host continuation", async () => {
    const f = fixture({ state: "password_upgrade_required", policy: null });
    await settle();
    expect(f.context.auth.continue).toHaveBeenCalledOnce();
  });
});
