import { useRouter } from "expo-router";
import Shield from "lucide-react-native/icons/shield";
import { Button } from "../parts/button.tsx";
import { useWords } from "../settings.tsx";

/** In the red top after a strong earthquake. */
export function SafetyLink() {
  const router = useRouter();
  const { site } = useWords();
  return (
    <Button
      kind="outline"
      isLink
      icon={Shield}
      style={{ marginTop: 20, alignSelf: "flex-start" }}
      onPress={() => router.push("/safety")}
    >
      {site.safetyNow}
    </Button>
  );
}
