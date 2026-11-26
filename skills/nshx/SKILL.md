---
name: nshx
description: Build ad hoc native macOS UI with nshx. Use when an agent needs a form, picker, review window, or interactive preview rendered through AppKit from TSX.
---

# nshx

Write Native Shell TSX. Its JSX compiler binds signal reads to native views, and `nshx` runs the result in QuickJS with AppKit. Use `signal` for state, `effect` for side effects, and native events such as `onPress` and `onChange`. React hooks and browser DOM APIs are unavailable.

## Workflow

1. **Resolve the launcher.** Run `nshx --version` and use `nshx --help` as the CLI contract. If the binary is absent from PATH, check `./target/debug/nshx` in the project checkout and build with `cargo build --locked` if needed. Proceed once the binary responds and a macOS desktop session is available.
2. **Build the window.** Copy [the text prompt](assets/ask-text.tsx) for a short form that fits its content on opening. Copy [the picker](assets/pick-items.tsx) for a scrollable list with a separate action row. Before writing custom components, read the [Native Shell TSX reference](references/tsx.md) for reactive props, conditional content, and changing lists. Keep task data in `host.params.input`.
3. **Launch and verify.** Run `printf '%s\n' '{"value":"Starting value"}' | nshx ./ask-text.tsx --input -` for the text prompt. For a picker, use the [layout check](references/tsx.md#check-a-scrollable-picker) on representative data, including long labels. In a disposable run, exercise submission and cancellation. Open a fresh window for the user's actual choice.
4. **Handle the response.** Treat exit status 0 as submission and parse the single JSON value from stdout. Status 2 with empty stdout means the window ended without submission. For a failed launch or execution, read stderr. Keep follow-up operations in the caller so they act on the user's actual response.
