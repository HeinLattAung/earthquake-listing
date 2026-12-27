import Check from "lucide-react-native/icons/check";
import type { ReactNode } from "react";
import { type LayoutChangeEvent, Modal, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { ColoursContext, PLAIN } from "../colours.ts";
import { useWords } from "../settings.tsx";
import { appWords } from "../words.ts";
import { Words } from "./text.tsx";

type SheetProps = { title: string; isOpen: boolean; onClose: () => void; children: ReactNode };

/** A page that slides up to choose something, and goes away again. */
export function Sheet({ title, isOpen, onClose, children }: SheetProps) {
  const { lang } = useWords();
  return (
    <Modal visible={isOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <ColoursContext value={PLAIN}>
        {/* A sheet does not know the edges of the screen by itself. */}
        <SafeAreaProvider>
          <SafeAreaView style={styles.sheet}>
            <View style={styles.top}>
              <Words kind="list" accessibilityRole="header" style={styles.grow}>
                {title}
              </Words>
              <Pressable accessibilityRole="button" onPress={onClose} hitSlop={8} style={styles.close}>
                <Words style={{ textDecorationLine: "underline" }}>{appWords[lang].close}</Words>
              </Pressable>
            </View>
            {children}
          </SafeAreaView>
        </SafeAreaProvider>
      </ColoursContext>
    </Modal>
  );
}

type OptionProps = {
  children: string;
  isChosen: boolean;
  onPress: () => void;
  onLayout?: (event: LayoutChangeEvent) => void;
};

export function Option({ children, isChosen, onPress, onLayout }: OptionProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={children}
      accessibilityState={{ checked: isChosen }}
      onPress={onPress}
      onLayout={onLayout}
      style={({ pressed }) => [
        styles.option,
        isChosen && { backgroundColor: PLAIN.selected },
        pressed && { backgroundColor: PLAIN.press },
      ]}
    >
      <Words kind={isChosen ? "strong" : "text"} style={styles.grow}>
        {children}
      </Words>
      {isChosen && <Check size={20} color={PLAIN.ink} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  sheet: { flex: 1, backgroundColor: PLAIN.page },
  top: { flexDirection: "row", alignItems: "center", minHeight: 60, paddingHorizontal: 16 },
  close: { minHeight: 44, justifyContent: "center" },
  option: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: PLAIN.line,
  },
});
