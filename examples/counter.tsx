import { host, mount, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import { Window } from "nsh/desktop";
import { initialCount } from "./initial-count";

function CounterButton(props: { symbol: string; description: string; onPress: () => void }) {
  return (
    <Button
      accessibilityLabel={props.description}
      onPress={props.onPress}
      style={{
        width: 64,
        height: 48,
        borderRadius: 10,
        backgroundColor: "#1755b8",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ color: "#ffffff", fontSize: 26, fontWeight: "bold" }}>{props.symbol}</Text>
    </Button>
  );
}

function Counter() {
  const count = signal(initialCount(host.params.args));

  return (
    <View style={{ flex: 1, padding: 24, gap: 16, justifyContent: "center", alignItems: "center" }}>
      <Text style={{ fontSize: 48, fontWeight: "bold" }}>{count()}</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <CounterButton symbol="−" description="Decrease by one" onPress={() => count.update((value) => value - 1)} />
        <CounterButton symbol="+" description="Increase by one" onPress={() => count.update((value) => value + 1)} />
      </View>
    </View>
  );
}

mount(() => <Window id="main" title="Counter">{Counter}</Window>);
