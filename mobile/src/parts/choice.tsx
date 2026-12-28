import { Pressable, StyleSheet, View } from "react-native";
import { ColoursContext, useColours } from "../colours.ts";
import { Words } from "./text.tsx";

type ChoiceProps<Value extends string | number> = {
  /** For screen readers: what is being chosen. */
  label: string;
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
};

/** One of a few options, all visible. */
export function Choice<Value extends string | number>({ label, options, value, onChange }: ChoiceProps<Value>) {
  const colours = useColours();
  const { ink, page, control, press } = colours;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.choice, { borderColor: control }]}>
      {options.map((option, i) => {
        const isChosen = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: isChosen }}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.option,
              i > 0 && { borderLeftWidth: 1, borderLeftColor: control },
              pressed && { backgroundColor: press },
              isChosen && { backgroundColor: ink },
            ]}
          >
            <ColoursContext value={isChosen ? { ...colours, ink: page } : colours}>
              <Words style={styles.label}>{option.label}</Words>
            </ColoursContext>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  choice: { flexDirection: "row", borderWidth: 1, borderRadius: 12, overflow: "hidden", maxWidth: 480 },
  option: { flex: 1, minHeight: 44, justifyContent: "center", paddingHorizontal: 6, paddingVertical: 4 },
  label: { textAlign: "center" },
});
