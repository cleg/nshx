import { mount, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import { Window } from "nsh/desktop";

function Summary() {
  const expanded = signal(false);

  return (
    <View style={{ alignItems: "flex-start", padding: 18, gap: 10, backgroundColor: "#f6f8fc" }}>
      <Text style={{ fontSize: 16, fontWeight: "bold", color: "#172234" }}>
        3 files ready
      </Text>
      {expanded() ? (
        <View style={{ gap: 6 }}>
          <Text style={{ color: "#172234" }}>2026-11-25-quarterly-report.csv</Text>
          <Text style={{ color: "#172234" }}>2026-11-25-summary.txt</Text>
          <Text style={{ color: "#172234" }}>2026-11-25-notes.md</Text>
        </View>
      ) : null}
      <Button
        accessibilityLabel={expanded() ? "Hide files" : "Show files"}
        onPress={() => expanded.update((value) => !value)}
        style={{ padding: 10, borderRadius: 6, backgroundColor: "#1755b8" }}
      >
        <Text style={{ color: "#ffffff" }}>{expanded() ? "Hide files" : "Show files"}</Text>
      </Button>
    </View>
  );
}

mount(() => (
  <Window id="main" title="Fit both" sizeToContent={true}>
    {Summary}
  </Window>
));
