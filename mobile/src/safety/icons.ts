import type { LucideIcon } from "lucide-react-native";
import Accessibility from "lucide-react-native/icons/accessibility";
import Activity from "lucide-react-native/icons/activity";
import Backpack from "lucide-react-native/icons/backpack";
import BedDouble from "lucide-react-native/icons/bed-double";
import BellRing from "lucide-react-native/icons/bell-ring";
import Building2 from "lucide-react-native/icons/building-2";
import Car from "lucide-react-native/icons/car";
import DoorOpen from "lucide-react-native/icons/door-open";
import Flame from "lucide-react-native/icons/flame";
import Footprints from "lucide-react-native/icons/footprints";
import Hammer from "lucide-react-native/icons/hammer";
import Hand from "lucide-react-native/icons/hand";
import MapPin from "lucide-react-native/icons/map-pin";
import MessageSquare from "lucide-react-native/icons/message-square";
import Mountain from "lucide-react-native/icons/mountain";
import Repeat from "lucide-react-native/icons/repeat";
import Search from "lucide-react-native/icons/search";
import Trees from "lucide-react-native/icons/trees";
import Waves from "lucide-react-native/icons/waves";
import Zap from "lucide-react-native/icons/zap";
import type { Safety } from "../../../src/words/safety.ts";

/** One for each piece of advice, in the same order as in src/words/safety.ts. A test counts them. */
export const ICONS: Record<keyof Safety["parts"], readonly LucideIcon[]> = {
  places: [BedDouble, Accessibility, Hand, Trees, Car, Building2],
  after: [Waves, Activity, Footprints, DoorOpen, Flame, Zap, Mountain, BellRing, MessageSquare],
  before: [Search, Hammer, Backpack, MapPin, Repeat],
};
