import { mount, Text, View } from "nsh";
import { Button } from "nsh/base";
import { currentWindow, Window } from "nsh/desktop";

const sizes = [
  { label: "Compact", width: 360, height: 240 },
  { label: "Expanded", width: 560, height: 420 },
];

function ResizeControls() {
  const window = currentWindow();

  return (
    <View style={{ flex: 1, padding: 20, gap: 12, backgroundColor: "#f6f8fc" }}>
      <Text style={{ fontSize: 16, color: "#172234" }}>
        {() => {
          const size = window?.state()?.contentBounds.size;
          return size ? `Content area: ${Math.round(size.width)} × ${Math.round(size.height)} pt` : "";
        }}
      </Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {sizes.map(({ label, width, height }) => (
          <Button
            accessibilityLabel={label}
            onPress={() => window?.setBounds({ size: { width, height } })}
            style={{ padding: 10, borderRadius: 6, backgroundColor: "#1755b8" }}
          >
            <Text style={{ color: "#ffffff" }}>{label}</Text>
          </Button>
        ))}
      </View>
    </View>
  );
}

mount(() => (
  <Window id="main" title="Resize window" defaultSize={{ width: 440, height: 280 }}>
    {ResizeControls}
  </Window>
));
