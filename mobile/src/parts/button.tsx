import type { LucideIcon } from "lucide-react-native";
import { ActivityIndicator, Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import type { Lang } from "../../../src/words/langs.ts";
import { useColours } from "../colours.ts";
import { Phrases, Words } from "./text.tsx";

type ButtonProps = {
  kind?: "outline" | "text";
  children: string;
  onPress?: () => void;
  isOff?: boolean;
  icon?: LucideIcon;
  /** Something was asked, and the answer is not there yet. */
  isWaiting?: boolean;
  /** It leaves the app or opens another screen. */
  isLink?: boolean;
  /** When it is not the language of the app. */
  lang?: Lang;
  style?: StyleProp<ViewStyle>;
};

export function Button({ kind = "text", children, onPress, isLink = false, style, ...rest }: ButtonProps) {
  const { icon: Icon, isWaiting = false, isOff = false, lang } = rest;
  const { ink, control, press } = useColours();
  const isText = kind === "text";
  return (
    <Pressable
      accessibilityRole={isLink ? "link" : "button"}
      accessibilityLabel={children}
      accessibilityState={{ disabled: isOff, busy: isWaiting }}
      disabled={isOff || isWaiting}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        !isText && [styles.outline, { borderColor: control }, pressed && { backgroundColor: press }],
        style,
      ]}
    >
      {({ pressed }) =>
        isText ? (
          <Words
            lang={lang}
            colour={isOff || pressed ? "soft" : "ink"}
            style={!isOff && { textDecorationLine: "underline" }}
          >
            {children}
          </Words>
        ) : (
          <View style={styles.inside}>
            {isWaiting ? <ActivityIndicator size={18} color={ink} /> : Icon && <Icon size={18} color={ink} />}
            <Phrases lang={lang} colour={isOff ? "soft" : "ink"}>
              {children}
            </Phrases>
          </View>
        )
      }
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 44, justifyContent: "center" },
  inside: { flexDirection: "row", alignItems: "center", gap: 8 },
  outline: { borderWidth: 1, borderRadius: 4, paddingHorizontal: 24, alignItems: "center" },
});
