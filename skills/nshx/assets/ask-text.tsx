import { host, mount, signal, Text, View } from "nsh";
import { Button, Input } from "nsh/base";
import { Application, Window } from "nsh/desktop";

function Action(props: { title: string; primary?: boolean; onPress: () => void }) {
  return (
    <Button
      accessibilityLabel={props.title}
      onPress={props.onPress}
      style={{
        height: 40,
        paddingHorizontal: 18,
        borderRadius: 8,
        backgroundColor: props.primary ? "#1755b8" : "#e5e9f0",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ color: props.primary ? "#ffffff" : "#172234", fontWeight: "bold" }}>
        {props.title}
      </Text>
    </Button>
  );
}

function AskText() {
  const input: unknown = host.params.input;
  const initial = typeof input === "object" && input !== null && "value" in input
    && typeof input.value === "string" ? input.value : "";
  const value = signal(initial);
  let submitted = false;

  function submit() {
    if (submitted) return;
    submitted = true;
    void host.call("nshx.resolve", { value: value() }).catch((error) => {
      submitted = false;
      console.error(error);
    });
  }

  return (
    <View style={{ backgroundColor: "#f6f8fc", padding: 24, gap: 14 }}>
      <Text style={{ color: "#172234", fontSize: 18, fontWeight: "bold" }}>
        Name for this item
      </Text>
      <Input
        accessibilityLabel="Name for this item"
        value={value()}
        onChange={({ value: next }) => value.set(next)}
        onSubmit={submit}
        style={{
          height: 44,
          paddingHorizontal: 12,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: "#8191a5",
          backgroundColor: "#ffffff",
          color: "#172234",
          fontSize: 16,
        }}
      />
      <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
        <Action title="Cancel" onPress={() => Application.quit()} />
        <Action title="Continue" primary onPress={submit} />
      </View>
    </View>
  );
}

mount(() => (
  <Window id="main" title="Choose a name" sizeToContent="height" minSize={{ width: 320, height: 180 }}>
    {AskText}
  </Window>
));
