import { mount, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import { Window } from "nsh/desktop";

function Details() {
  const expanded = signal(false);

  return (
    <View style={{ padding: 20, gap: 12, backgroundColor: "#f6f8fc" }}>
      <Text style={{ fontSize: 18, fontWeight: "bold", color: "#172234" }}>
        Export ready
      </Text>
      <Button
        accessibilityLabel={expanded() ? "Hide details" : "Show details"}
        onPress={() => expanded.update((value) => !value)}
        style={{ alignSelf: "flex-start", padding: 10, borderRadius: 6, backgroundColor: "#1755b8" }}
      >
        <Text style={{ color: "#ffffff" }}>
          {expanded() ? "Hide details" : "Show details"}
        </Text>
      </Button>
      {expanded() ? (
        <View style={{ gap: 8, padding: 12, borderRadius: 6, backgroundColor: "#e2eaff" }}>
          <Text style={{ color: "#172234" }}>File: quarterly-report.csv</Text>
          <Text style={{ color: "#172234" }}>Records: 128</Text>
          <Text style={{ color: "#172234" }}>Format: CSV, UTF-8</Text>
        </View>
      ) : null}
    </View>
  );
}

mount(() => (
  <Window id="main" title="Fit height" defaultSize={{ width: 360, height: 240 }} sizeToContent="height">
    {Details}
  </Window>
));
