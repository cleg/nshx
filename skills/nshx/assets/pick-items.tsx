import { effect, host, mount, Scroll, signal, Text, View, type ViewRef } from "nsh";
import { Button } from "nsh/base";
import { Application, currentWindow, Window } from "nsh/desktop";

type Item = { id: string; label: string };
type Bounds = {
  origin: { x: number; y: number };
  size: { width: number; height: number };
};

function readItems(input: unknown): Item[] {
  if (typeof input !== "object" || input === null || !("items" in input) || !Array.isArray(input.items)) {
    throw new Error("Expected an object with an items array");
  }
  const ids = new Set<string>();
  return input.items.map((item: unknown) => {
    if (typeof item !== "object" || item === null || !("id" in item) || !("label" in item)
      || typeof item.id !== "string" || typeof item.label !== "string" || ids.has(item.id)) {
      throw new Error("Each item needs a unique string id and a string label");
    }
    ids.add(item.id);
    return { id: item.id, label: item.label };
  });
}

function Action(props: {
  title: string;
  primary?: boolean;
  onPress: () => void;
  ref?: (node: ViewRef) => void;
}) {
  return (
    <Button
      accessibilityLabel={props.title}
      onPress={props.onPress}
      ref={props.ref}
      style={{
        height: 36,
        paddingHorizontal: 14,
        borderRadius: 8,
        backgroundColor: props.primary ? "#1755b8" : "#e5e9f0",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ color: props.primary ? "#ffffff" : "#172234" }}>{props.title}</Text>
    </Button>
  );
}

function bottom(bounds: Bounds) {
  return bounds.origin.y + bounds.size.height;
}

function inside(bounds: Bounds, size: Bounds["size"]) {
  // Allow subpixel rounding between layout and native mounting.
  return bounds.size.width > 0 && bounds.size.height > 0
    && bounds.origin.x >= -1 && bounds.origin.y >= -1
    && bounds.origin.x + bounds.size.width <= size.width + 1
    && bottom(bounds) <= size.height + 1;
}

function Picker() {
  const items = readItems(host.params.input);
  const selected = signal(items.map(() => true));
  const args = host.params.args;
  const checkLayout = Array.isArray(args) && args.includes("--check-layout");
  let body: ViewRef | undefined;
  let footer: ViewRef | undefined;
  let cancel: ViewRef | undefined;
  let apply: ViewRef | undefined;
  let submitted = false;

  function submit(value: unknown) {
    if (submitted) return;
    submitted = true;
    void host.call("nshx.resolve", value).catch((error) => {
      submitted = false;
      console.error(error);
    });
  }

  if (checkLayout) {
    const window = currentWindow();
    let measuring = false;
    effect(() => {
      const state = window?.state();
      if (measuring || !state?.visible) return;
      measuring = true;
      const viewport = state.contentBounds.size;
      // Measure together after layout, once the actual window is visible.
      void Promise.all([body?.measure(), footer?.measure(), cancel?.measure(), apply?.measure()])
        .then(([listLayout, actionsLayout, cancelLayout, applyLayout]) => {
          if (!listLayout || !actionsLayout || !cancelLayout || !applyLayout) {
            submit({ fits: false, viewport, error: "Could not measure the list and both actions" });
            return;
          }
          const list = listLayout.bounds;
          const actions = actionsLayout.bounds;
          const cancelButton = cancelLayout.bounds;
          const applyButton = applyLayout.bounds;
          const fits = inside(list, viewport)
            && inside(actions, viewport)
            && inside(cancelButton, actions.size)
            && inside(applyButton, actions.size)
            && bottom(list) <= actions.origin.y + 1;
          submit({ fits, viewport, list, actions, cancelButton, applyButton });
        })
        .catch((error) => submit({ fits: false, viewport, error: String(error) }));
    });
  }

  return (
    <View style={{ flex: 1, padding: 16, gap: 10, backgroundColor: "#f6f8fc" }}>
      <Text style={{ fontSize: 18, fontWeight: "bold", color: "#172234" }}>Choose items</Text>
      <Scroll
        ref={checkLayout ? (node) => { body = node; } : undefined}
        style={{ flex: 1, minHeight: 0 }}
      >
        <View style={{ gap: 6 }}>
          {items.map((item, index) => (
            <Button
              accessibilityLabel={item.label}
              onPress={() => selected.update((values) =>
                values.map((value, i) => i === index ? !value : value))}
              style={{
                padding: 8,
                borderRadius: 6,
                backgroundColor: selected()[index] ? "#e2eaff" : "#ffffff",
              }}
            >
              <Text style={{ color: "#172234" }}>
                {`${selected()[index] ? "Included" : "Excluded"} · ${item.label}`}
              </Text>
            </Button>
          ))}
        </View>
      </Scroll>
      <View
        ref={checkLayout ? (node) => { footer = node; } : undefined}
        style={{ flexDirection: "row", justifyContent: "flex-end", flexShrink: 0, gap: 8 }}
      >
        <Action
          title="Cancel"
          onPress={() => Application.quit()}
          ref={checkLayout ? (node) => { cancel = node; } : undefined}
        />
        <Action
          title="Apply selection"
          primary
          onPress={() => submit({ selectedIds: items.filter((_, i) => selected()[i]).map(({ id }) => id) })}
          ref={checkLayout ? (node) => { apply = node; } : undefined}
        />
      </View>
    </View>
  );
}

mount(() => (
  <Window
    id="main"
    title="Choose items"
    defaultSize={{ width: 480, height: 320 }}
    minSize={{ width: 360, height: 240 }}
  >
    {Picker}
  </Window>
));
