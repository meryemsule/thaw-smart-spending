import React from "react";
import { View } from "react-native";
import { Button, Field } from "../src/ui";
import { usePrefs, paint } from "../src/preferences";
function Controls({ dark, disabled }: { dark: boolean; disabled: boolean }) {
  const [value, setValue] = React.useState("");
  React.useLayoutEffect(() => {
    usePrefs.setState({ dark });
  }, [dark]);
  usePrefs((p) => p.dark);
  return (
    <View
      style={{
        padding: 24,
        gap: 16,
        width: 355,
        backgroundColor: paint("#eaf5ff"),
      }}
    >
      <Field label="Ürün adı" value={value} onChangeText={setValue} />
      <Button primary onPress={() => setValue("Kulaklık")} disabled={disabled}>
        Kulaklık
      </Button>
      <Button plain onPress={() => setValue("")}>
        Temizle
      </Button>
    </View>
  );
}
export default {
  title: "THAW/Ürün formu",
  component: Controls,
  args: { dark: false, disabled: false },
};
export const Light = {};
export const Dark = { args: { dark: true } };
export const Disabled = { args: { disabled: true } };
