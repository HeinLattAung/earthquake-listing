import ChevronDown from "lucide-react-native/icons/chevron-down";
import Search from "lucide-react-native/icons/search";
import { type ComponentRef, useRef, useState } from "react";
import { Pressable, ScrollView, type StyleProp, StyleSheet, TextInput, View, type ViewStyle } from "react-native";
import type { City } from "../../../src/core/cities.ts";
import { findTowns } from "../../../src/core/find-towns.ts";
import { PLAIN, useColours } from "../colours.ts";
import { useRegion, useWords } from "../settings.tsx";
import { Option, Sheet } from "./sheet.tsx";
import { FONTS, Phrases, useScale, Words } from "./text.tsx";

type FieldProps = {
  label: string;
  /** What is chosen now. */
  text: string;
  /** The label stands beside the field, not above it. */
  isInline?: boolean;
  isSearch?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Looks like a list field, and opens a sheet. */
function Field({ label, text, isInline, isSearch, onPress, style }: FieldProps) {
  const { ink, control, press } = useColours();
  const Icon = isSearch ? Search : ChevronDown;
  return (
    <View style={[isInline ? styles.inline : styles.stacked, style]}>
      <Words kind="strong">{label}</Words>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${text}`}
        onPress={onPress}
        style={({ pressed }) => [
          styles.field,
          isInline && styles.inlineField,
          { borderColor: control },
          pressed && { backgroundColor: press },
        ]}
      >
        <Words style={styles.grow}>{text}</Words>
        <Icon size={18} color={ink} />
      </Pressable>
    </View>
  );
}

type SelectProps<Value> = Pick<FieldProps, "label" | "isInline" | "style"> & {
  options: readonly { value: Value; label: string }[];
  value: Value;
  /** Instead of the label of the chosen option. */
  text?: string;
  onChange: (value: Value) => void;
};

/** One of many options. */
export function Select<Value extends string | number | null>({
  options,
  value,
  text,
  onChange,
  ...field
}: SelectProps<Value>) {
  const [isOpen, setIsOpen] = useState(false);
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  return (
    <>
      <Field
        {...field}
        text={text ?? options.find((option) => option.value === value)?.label ?? ""}
        onPress={() => setIsOpen(true)}
      />
      <Sheet title={field.label} isOpen={isOpen} onClose={() => setIsOpen(false)}>
        <ScrollView ref={list}>
          {options.map((option) => {
            const isChosen = option.value === value;
            return (
              <Option
                key={option.value}
                isChosen={isChosen}
                onPress={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                // 1900 is at the end of 127 years. The sheet opens where the choice is.
                onLayout={
                  isChosen
                    ? ({ nativeEvent: { layout } }) =>
                        list.current?.scrollTo({ y: Math.max(0, layout.y - 4 * layout.height), animated: false })
                    : undefined
                }
              >
                {option.label}
              </Option>
            );
          })}
        </ScrollView>
      </Sheet>
    </>
  );
}

type TownFieldProps = {
  label: string;
  /** Shown while no town is chosen. */
  empty: string;
  towns: readonly City[];
  town: City | null;
  /** The choice of no town, if there is one. */
  none?: string;
  onChoose: (town: City | null) => void;
};

/** Large cities at once, and every other town by typing. */
export function TownField({ label, empty, towns, town, none, onChoose }: TownFieldProps) {
  const t = useWords();
  const { cities } = useRegion();
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState("");
  const isTyped = text.trim() !== "";
  const found = isTyped ? findTowns(towns, text, 12, t.town) : cities;
  const choose = (next: City | null) => {
    onChoose(next);
    setIsOpen(false);
  };
  return (
    <>
      <Field
        label={label}
        text={town ? t.town(town.name) : empty}
        isSearch
        onPress={() => {
          setText("");
          setIsOpen(true);
        }}
      />
      <Sheet title={label} isOpen={isOpen} onClose={() => setIsOpen(false)}>
        <SearchInput
          label={label}
          placeholder={t.near.typeTown}
          value={text}
          onChange={setText}
          onSubmit={() => isTyped && found[0] && choose(found[0])}
        />
        {/* The first touch chooses, also while the keyboard is open. */}
        <ScrollView keyboardShouldPersistTaps="handled" accessibilityLabel={t.history.suggestions}>
          {none && !isTyped && (
            <Option isChosen={town === null} onPress={() => choose(null)}>
              {none}
            </Option>
          )}
          {found.map((each) => (
            <Option key={each.name} isChosen={each.name === town?.name} onPress={() => choose(each)}>
              {t.town(each.name)}
            </Option>
          ))}
          {found.length === 0 && (
            <Phrases accessibilityLiveRegion="polite" colour="soft" style={{ padding: 16 }}>
              {t.history.noTown}
            </Phrases>
          )}
        </ScrollView>
      </Sheet>
    </>
  );
}

type SearchInputProps = {
  label: string;
  placeholder: string;
  value: string;
  onChange: (text: string) => void;
  onSubmit: () => void;
};

/** At the top of a sheet. */
export function SearchInput({ label, placeholder, value, onChange, onSubmit }: SearchInputProps) {
  const { lang } = useWords();
  const scale = useScale("text");
  return (
    <View style={styles.search}>
      <Search size={18} color={PLAIN.ink} />
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={PLAIN.soft}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        onSubmitEditing={onSubmit}
        allowFontScaling={false}
        style={[styles.input, { fontFamily: FONTS[lang].text, fontSize: 16 * scale }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 },
  stacked: { gap: 4 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderWidth: 1,
    borderRadius: 12,
  },
  inlineField: { flexGrow: 1, minWidth: 160 },
  grow: { flex: 1 },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: PLAIN.control,
  },
  input: { flex: 1, minHeight: 46, paddingVertical: 8, color: PLAIN.ink },
});
