import { useRouter } from "expo-router";
import Bell from "lucide-react-native/icons/bell";
import { Button } from "../parts/button.tsx";
import { useWords } from "../settings.tsx";

export function AlertsLink() {
  const { alerts } = useWords();
  const router = useRouter();
  return (
    <Button
      kind="outline"
      isLink
      icon={Bell}
      style={{ marginTop: 16, alignSelf: "flex-start" }}
      onPress={() => router.push("/notifications")}
    >
      {alerts.link}
    </Button>
  );
}
