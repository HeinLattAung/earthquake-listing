import { Tabs } from "expo-router";
import { TabBar } from "../../parts/tab-bar.tsx";

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false }}
      // Going back returns to where the reader was, also to the page of an earthquake that led here.
      backBehavior="history"
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="near" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="safety" />
    </Tabs>
  );
}
