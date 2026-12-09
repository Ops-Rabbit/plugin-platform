/** Attach this browser entry to an existing plugin; it has no backend imports. */
export function mount(target, context) {
  const document = target.ownerDocument;
  const title = document.createElement("h1");
  title.textContent = context.locale.startsWith("es")
    ? "Iniciar sesión"
    : "Sign in";
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  const controls = document.createElement("div");
  target.append(title, status, controls);
  let disposed = false;
  let busy = false;
  const isActive = () => !disposed && !context.lifecycle.signal.aborted;
  const buttons = new Set();
  const lockedEmails = new Set();
  const blockedButtons = new Set();
  const run = async (operation) => {
    if (!isActive() || busy) return;
    busy = true;
    for (const button of buttons) button.disabled = true;
    try {
      await operation();
    } catch (error) {
      if (!isActive()) return;
      if (error?.code === "acceptance_revision_changed") {
        try {
          await render();
          if (!isActive()) return;
          status.textContent = context.locale.startsWith("es")
            ? "Las políticas han cambiado. Revísalas y vuelve a aceptarlas."
            : "Policies have changed. Review them and accept again.";
        } catch {
          if (!isActive()) return;
          status.textContent = context.locale.startsWith("es")
            ? "No se pudieron cargar las políticas. Vuelve a abrir la página."
            : "Policies could not be loaded. Reopen the page.";
        }
      } else if (error?.code === "password_login_locked") {
        status.textContent = context.locale.startsWith("es")
          ? "El acceso con contraseña está bloqueado. Contacta con un administrador para restablecerla."
          : "Password sign-in is locked. Contact an administrator to reset your password.";
      } else {
        status.textContent = context.locale.startsWith("es")
          ? "No se pudo completar la solicitud. Vuelve a intentarlo."
          : "The request could not be completed. Please try again.";
      }
    } finally {
      busy = false;
      if (isActive())
        for (const button of buttons)
          button.disabled = blockedButtons.has(button);
    }
  };
  const button = (label, operation) => {
    const element = document.createElement("button");
    element.type = "button";
    element.textContent = label;
    element.onclick = () => void run(operation);
    buttons.add(element);
    controls.append(element);
    return element;
  };
  const render = async () => {
    if (!isActive()) return;
    const readiness = await context.auth.readiness();
    if (!isActive()) return;
    controls.replaceChildren();
    buttons.clear();
    if (
      readiness.state === "ready" ||
      readiness.state === "password_upgrade_required"
    ) {
      await context.auth.continue();
      return;
    }
    if (readiness.state === "acceptance_required" && readiness.policy) {
      const policy = readiness.policy;
      const checks = [];
      for (const doc of policy.documents) {
        const heading = document.createElement("h2");
        heading.textContent = doc.title;
        const text = document.createElement("pre");
        text.textContent = doc.text;
        controls.append(heading, text);
        if (policy.layout === "separate") addCheck(doc.title);
      }
      if (policy.layout === "combined")
        addCheck(policy.documents.map((doc) => doc.title).join(" + "));
      function addCheck(label) {
        const wrapper = document.createElement("label");
        const input = document.createElement("input");
        input.type = "checkbox";
        input.checked = false;
        wrapper.append(input, document.createTextNode(label));
        checks.push(input);
        controls.append(wrapper);
      }
      button(
        context.locale.startsWith("es")
          ? "Acepto y continúo"
          : "Accept and continue",
        async () => {
          if (!checks.length || checks.some((check) => !check.checked)) return;
          await context.auth.accept({
            revision: policy.revision,
            locale: context.locale,
            documents: Object.fromEntries(
              policy.documents.map((doc) => [
                doc.id,
                { version: doc.version, accepted: true },
              ]),
            ),
          });
          if (!isActive()) return;
          await context.auth.continue();
        },
      );
      button(
        context.locale.startsWith("es") ? "Cerrar sesión" : "Sign out",
        () => context.auth.signOut(),
      );
      return;
    }
    for (const method of context.methods) {
      if (method.kind !== "password") {
        button(method.label, () => context.auth.startSignIn(method.id));
        continue;
      }
      const form = document.createElement("form");
      const email = document.createElement("input");
      email.type = "email";
      email.name = "email";
      email.autocomplete = "username";
      email.required = true;
      email.setAttribute(
        "aria-label",
        context.locale.startsWith("es") ? "Correo electrónico" : "Email",
      );
      const password = document.createElement("input");
      password.type = "password";
      password.name = "password";
      password.autocomplete = "current-password";
      password.required = true;
      password.setAttribute(
        "aria-label",
        context.locale.startsWith("es") ? "Contraseña" : "Password",
      );
      const submit = document.createElement("button");
      submit.type = "submit";
      submit.textContent = method.label;
      buttons.add(submit);
      const updateLockedState = () => {
        if (!isActive()) return;
        if (lockedEmails.has(email.value.trim().toLowerCase()))
          blockedButtons.add(submit);
        else blockedButtons.delete(submit);
        submit.disabled = busy || blockedButtons.has(submit);
      };
      email.oninput = updateLockedState;
      form.append(email, password, submit);
      form.onsubmit = (event) => {
        event.preventDefault();
        if (lockedEmails.has(email.value.trim().toLowerCase())) return;
        void run(async () => {
          const input = { email: email.value, password: password.value };
          password.value = "";
          try {
            await context.auth.signInWithPassword(input);
          } catch (error) {
            if (isActive() && error?.code === "password_login_locked") {
              lockedEmails.add(input.email.trim().toLowerCase());
              updateLockedState();
            }
            throw error;
          } finally {
            input.password = "";
          }
          await render();
        });
      };
      controls.append(form);
    }
  };
  void run(render);
  return {
    destroy() {
      disposed = true;
      for (const button of buttons) button.onclick = null;
      buttons.clear();
      blockedButtons.clear();
      lockedEmails.clear();
      target.replaceChildren();
    },
  };
}
