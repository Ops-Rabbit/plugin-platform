# How a plugin runs

[Documentation index](README.md) · [Project files](plugin-anatomy.md)

The manifest describes what the package requests. Registration supplies the code for each executable capability. For Status Lab the ID, risk, audience and required permission must agree in both places.

```mermaid
flowchart LR
  A[TypeScript] -->|build| B[JavaScript]
  M[Manifest] --> C[Registration check]
  B --> C
  C --> D[ZIP]
  D --> E[Host validation]
  E --> F[Admin review]
  F --> G[Deployment]
  G --> H[Tenant enablement]
```

Local checking imports code. Host intake inspects the package before execution. Approval permits the next administrative step. Runtime access is decided again on each invocation.

```mermaid
sequenceDiagram
  participant U as User
  participant A as Agent
  participant H as OpsRabbit
  participant P as Plugin
  U->>A: Ask for api status
  A->>H: Request selected tool
  alt Enabled and authorized
    H->>P: Supply input and scoped context
    P-->>H: Optional progress, then result
    H-->>A: Tool result
  else Unavailable or denied
    H-->>A: No execution
  end
  A-->>U: Explain outcome
```

Use host context for tenant and actor identity. Never trust a caller-supplied tenant ID. A **broker** is a host service exposed under specific conditions. If it is missing, report the unavailable operation without attempting direct access. Status Lab needs no storage broker. A records plugin must also handle cancellation, retention and deletion. See [recipes](cookbook.md).
