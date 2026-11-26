<img src="resources/Icon-512.png" width="112" align="right" alt="nshx app icon">

# nshx

**Native macOS windows for scripts and agents.**

Give `nshx` a local TSX file to open a form, picker, preview, or a custom tool.
The caller can pass in JSON and receive the user's response on stdout. The
launcher bundles local imports on each run and executes the UI in QuickJS
with AppKit through [Native Shell](https://github.com/longbridge/nsh).

## Quick start

Build from this checkout on macOS with Rust 1.97 or newer and the Xcode Command
Line Tools. Run the examples from a logged-in macOS desktop session.

```sh
cargo install --path . --locked
nshx --version
nshx examples/counter.tsx -- 41
```

To try a form that returns a result, edit the prefilled text and click **Continue**.

```sh
printf '%s\n' '{"value":"Draft title"}' |
  nshx skills/nshx/assets/ask-text.tsx --input -
```

If you enter `Release notes`, the command prints `{"value":"Release notes"}`.
Clicking **Cancel** or closing the window returns exit status `2` with empty stdout.

## Write a window

Save this as `confirm.tsx` and run `nshx confirm.tsx`. The launcher accepts `.ts`
and `.tsx` entry files. Use Native Shell's JSX components and signals for the UI.

```tsx
import { host, mount, Text, View } from "nsh";
import { Button } from "nsh/base";
import { Window } from "nsh/desktop";

function Confirm() {
  return (
    <View style={{ padding: 24, gap: 12 }}>
      <Text>Use this draft?</Text>
      <Button
        onPress={() => { void host.call("nshx.resolve", { accepted: true }); }}
        style={{ height: 36, paddingHorizontal: 16, backgroundColor: "#1755b8", borderRadius: 8, justifyContent: "center" }}
      >
        <Text style={{ color: "#ffffff" }}>Confirm</Text>
      </Button>
    </View>
  );
}

mount(() => <Window id="main" title="Review draft" sizeToContent="height">{Confirm}</Window>);
```

## CLI contract

```text
nshx [OPTIONS] <ENTRY> [-- <ARG>...]
```

| Option | Behavior |
| --- | --- |
| `--input FILE` | Read one JSON value into `host.params.input`. Use `--input -` to read from stdin. The default is `null`. |
| `--icon FILE` | Override the embedded Dock icon for this launch. Use a PNG or another image AppKit can open. |
| `-- <ARG>...` | Pass positional strings to `host.params.args`. |

`host.call("nshx.resolve", result)` accepts the first submission and closes the
app. Diagnostics and script logs go to stderr.

| Exit status | Outcome | stdout |
| --- | --- | --- |
| `0` | Submitted | One JSON value followed by a newline |
| `2` | Closed without submitting | Empty |
| `1` | Launch or runtime failure | Empty |

## Agent skill and examples

Point an agent such as Goose at the [nshx skill](skills/nshx/SKILL.md). It includes
a [text prompt](skills/nshx/assets/ask-text.tsx), a [scrollable picker](skills/nshx/assets/pick-items.tsx),
and a [TSX reference](skills/nshx/references/tsx.md) covering reactivity, controls,
and layout.

- [Counter](examples/counter.tsx) reads its starting value from the command line.
- [Fit height](examples/fit-height.tsx) and [fit both dimensions](examples/fit-both.tsx)
  size a window to its content.
- [Resize a window](examples/resize-window.tsx) demonstrates `setBounds()`.
- [Long list](examples/long-list.tsx) keeps its actions visible while the list scrolls.

## Runtime and license notices

Run scripts you trust. An optional `nsh.json` can declare
[Native Shell capabilities](https://nsh.dev/docs/sandbox-and-capabilities/#capabilities).
Without a declaration, `nshx` uses Native Shell's permissive defaults.
The launcher always grants its own `nshx.resolve` call.

`nshx` uses [Native Shell v0.7.0](https://github.com/longbridge/nsh/tree/v0.7.0)
by Longbridge under the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0).
Distributions that bundle Native Shell should include its license text and any
applicable attribution notices.
