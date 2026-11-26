# Native Shell TSX for nshx

## Imports and reactivity

- Import `mount`, `signal`, `computed`, `effect`, `host`, `Text`, and `View` as needed from `nsh`. Use `Window` and `Application` from `nsh/desktop`. Mount a visible window with `mount(() => <Window id="main" title="Review">{Review}</Window>)`. Pass `Review` as a child function so it runs inside the window's context.
- Read a signal with `value()`. Write with `value.set(next)` or `value.update(current => next)`. Pass event handlers as functions and read current state when the event fires, as in `onPress={() => submit(value())}`.
- Read signals and changing props inside JSX expressions. The compiler binds those reads to the affected prop or child. A component's body sets up the view once per mount. A plain local such as `const label = value()` takes a snapshot, as does destructuring a changing prop in the component parameter or body.
- Use `computed(() => ...)` for a derived reactive value and read it with `derived()`. Use `effect(() => ...)` for work that should run when the signals it reads change. Dependencies are tracked from reads during the callback.
- Use local TS or TSX imports for reusable components and data transforms. Keep the entry's dependencies compatible with Native Shell's installed runtime.

```tsx
import { computed, signal, Text, View } from "nsh";
import { Input } from "nsh/base";

function Greeting(props: { name: string }) {
  return <Text>{`Hello, ${props.name}`}</Text>;
}

function NameField() {
  const name = signal("Ada");
  const trimmed = computed(() => name().trim());
  return (
    <View style={{ gap: 8 }}>
      <Input
        accessibilityLabel="Name"
        value={name()}
        onChange={({ value }) => name.set(value)}
      />
      <Greeting name={trimmed()} />
    </View>
  );
}
```

In `Greeting`, `const { name } = props` would keep the first name on screen. Reading `props.name` inside JSX keeps the greeting in sync with the input.

## Conditional content and lists

Use the built-in JSX tags `If` and `Each` without importing them. `If` switches branches when the condition changes. `Each` keeps existing rows when their keys survive an update or reorder. Read the row arguments as accessors with `item()` and `index()`.

```tsx
function Items(props: { items: { id: string; label: string }[] }) {
  return (
    <If when={props.items.length > 0} else={<Text>No items</Text>}>
      <Each of={props.items} key={(item) => item.id}>
        {(item, index) => <Text>{`${index() + 1}. ${item().label}`}</Text>}
      </Each>
    </If>
  );
}
```

Pass changing data with `<Items items={items()} />`. Use `.map()` for a fixed collection such as the input rows in the picker template. Use `Each` when rows can be added, removed, or reordered and their identity matters.

## Controls and layout

- Import `Button` and `Input` from `nsh/base`. Give each button visible `Text` content inside it. Set its width or padding, height, fill, and text color. Use `accessibilityLabel` for symbol-only actions. A `label` prop by itself may compile and still leave the button invisible.
- Give each input a visible label and an accessibility label. Bind its value with `value={value()}` and update it with `onChange={({ value: next }) => value.set(next)}`. Set a minimum usable height and a border or fill.
- Prefer a single window with one primary action, an explicit cancel action when appropriate, clear focus order, and an ordinary close affordance. Use explicit contrasting colors and sizes. Exercise the keyboard behavior if the interface promises it.
- Use Native Shell components and props in JSX. HTML tags, browser DOM events, and React hooks are outside this TSX API.

## Size a short form

- Set `sizeToContent="height"` on `Window` to fit a short form's content area vertically while keeping its width independent. Use `defaultSize` for the opening size and `minSize` to keep controls usable when the user resizes the window.
- Let the root's height come from its fields, padding and gaps. Avoid `flex: 1` or percentage heights on the fitted axis. Use the text prompt template as an example.
- To move or resize a window imperatively, use `currentWindow()` while rendering and keep the returned handle. Its `setBounds()` sets the outer frame. Compare `state().bounds` and `state().contentBounds` when you need to account for the title bar.

## Check a scrollable picker

Place the header, `Scroll`, and action row in a column that fills the window. Give the scroll viewport `flex: 1` and `minHeight: 0`, and keep the action row outside it with `flexShrink: 0`. Set a minimum window size that leaves room for both. Check with actual labels, and repeat with `defaultSize` temporarily set to `minSize`.

```sh
printf '%s\n' '{"items":[{"id":"a","label":"First item"}]}' |
  nshx ./pick-items.tsx --input - -- --check-layout
```

The picker waits until the window is visible and measures the list and buttons together with `ref.measure()`. Its JSON result includes `fits`, the viewport size and the measured bounds. Require `fits: true` in the calling check. Both `measure().bounds` and `onLayout` report coordinates relative to the immediate parent. To compare nodes in different branches, use `measure().pagePosition` in the same root. Exercise scrolling and button clicks separately.

## Process and results

- Read JSON from `host.params.input` and validate its shape. With no `--input`, the value is `null`. Read optional positional strings from `host.params.args`.
- Submit once with `host.call("nshx.resolve", result)`. The launcher grants this call, closes the app, and writes the first accepted JSON result to stdout. Keep `console.log` for human-readable diagnostics in stderr.
- The default policy exits when the last window closes. Use `Application.quit()` to cancel explicitly. An adjacent `nsh.json` with an explicit `application.quitMode` can change window-close behavior.
- Inspect the full error output when compilation or launch fails. If the process stays active without a window, check that the script mounts a `Window` or deliberately calls `Application.quit()`. If a button is absent, check its text child, layout bounds, and colors before changing its event handler.
