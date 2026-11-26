import { host, mount, Scroll, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import { Application, Window } from "nsh/desktop";

const items = Array.from({ length: 100 }, (_, index) => {
  const id = String(index + 1).padStart(3, "0");
  const label = index % 10 === 0
    ? `Item ${id} · A longer label to check how the row wraps when the window is narrow`
    : `Item ${id}`;
  return { id, label };
});

function LongList() {
  const selected = signal<string[]>([]);

  function toggle(id: string) {
    selected.update((ids) => ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]);
  }

  function submit() {
    void host.call("nshx.resolve", { selectedIds: selected() }).catch(console.error);
  }

  return (
    <View style={{ flex: 1, padding: 16, gap: 10, backgroundColor: "#f6f8fc" }}>
      <Text style={{ fontSize: 18, fontWeight: "bold", color: "#172234" }}>
        {`Selected ${selected().length} of ${items.length}`}
      </Text>
      <Scroll style={{ flex: 1, minHeight: 0 }}>
        <View style={{ gap: 6 }}>
          {items.map(({ id, label }) => (
            <Button
              accessibilityLabel={label}
              onPress={() => toggle(id)}
              style={{ padding: 8, borderRadius: 6, backgroundColor: "#ffffff" }}
            >
              <Text style={{ color: "#172234" }}>
                {`${selected().includes(id) ? "☑" : "☐"} ${label}`}
              </Text>
            </Button>
          ))}
        </View>
      </Scroll>
      <View style={{ flexDirection: "row", justifyContent: "flex-end", flexShrink: 0, gap: 8 }}>
        <Button
          accessibilityLabel="Cancel"
          onPress={() => Application.quit()}
          style={{ padding: 10, borderRadius: 6, backgroundColor: "#e5e9f0" }}
        >
          <Text style={{ color: "#172234" }}>Cancel</Text>
        </Button>
        <Button
          accessibilityLabel="Apply selection"
          onPress={submit}
          style={{ padding: 10, borderRadius: 6, backgroundColor: "#1755b8" }}
        >
          <Text style={{ color: "#ffffff" }}>Apply selection</Text>
        </Button>
      </View>
    </View>
  );
}

mount(() => (
  <Window
    id="main"
    title="Long list test"
    defaultSize={{ width: 480, height: 320 }}
    minSize={{ width: 360, height: 240 }}
  >
    {LongList}
  </Window>
));
