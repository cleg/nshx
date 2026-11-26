# nshx

## Working in this project

- Read [README.md](README.md) for the public CLI contract and
  [the TSX reference](skills/nshx/references/tsx.md) for Native Shell APIs.
  See `examples/` for runnable UI.
- Keep the launcher small. It bundles local TypeScript once per invocation
  and runs it through Native Shell's QuickJS and AppKit integration. Window
  size belongs in TSX. The project has no watcher, live reload, or CLI sizing
  flags. Update source files in place without rebuilding a source archive.
- Check API behavior against the Native Shell revision in `Cargo.toml`.
  `src/main.rs` parses and validates CLI arguments. `src/macos.rs` owns
  bundling, display checking, capabilities, and the result channel.

## Runtime contract and checks

- Preserve `host.params.input`, `host.params.args`, and
  `host.call("nshx.resolve", result)`. The first accepted result produces
  one JSON value and a newline on stdout with status 0. Closing without
  submission returns 2 with empty stdout. Launcher failures return 1 with
  diagnostics on stderr.
- The launcher grants `nshx.resolve` in Rust. Today it uses the manifest's
  capability declaration when present and `Capabilities::all()` otherwise.
  The proposed one-window host policy has yet to be implemented. The current
  templates need `application` for their `Application.quit()` buttons.
- Use `cargo fmt --check` and `cargo build --locked` for Rust changes.
  In a desktop smoke test, check submit, Cancel, and window close. If AppKit
  sees zero displays, the launcher exits before entering its event loop.
  Run the interactive smoke test from a logged-in macOS Terminal. Report
  bundling and headless layout checks separately from native rendering,
  scrolling, and clicks.
- Use `sizeToContent="height"` for compact forms. For long lists, give the
  scroll viewport the flexible space and keep actions in a sibling row.
  The picker template's `-- --check-layout` measures the bounds of the
  viewport, list, and both buttons after the window becomes visible. Check
  long labels at the minimum supported size. `WindowRef.setBounds()` uses
  outer-frame dimensions, while `defaultSize` and `contentBounds` use
  content dimensions.
