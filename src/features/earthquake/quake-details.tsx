import { Phrases } from "../../components/phrases.tsx";
import { useWords } from "../../components/words.tsx";
import Link from "next/link";
import { Button } from "../../components/ui/button.tsx";
import { buttonStyle } from "../../components/ui/button-style.ts";
import type { City } from "../../core/cities.ts";
import type { Earthquake } from "../../core/earthquake.ts";

type QuakeDetailsProps = {
  quake: Earthquake;
  /** Used instead of the magnitude and place, which the headline already gives. */
  title?: string;
  city: City | null;
  isPreview: boolean;
  /** To its page. Not needed on that page itself. */
  href?: string;
  onEarlier?: () => void;
  onLater?: () => void;
};

export function QuakeDetails({ quake, title, city, isPreview, href, onEarlier, onLater }: QuakeDetailsProps) {
  const t = useWords();
  return (
    <div>
      {/* The height fits the longest text, so the buttons stay where they are. */}
      <div aria-live={isPreview ? "off" : "polite"} className="min-h-[8.75rem] @min-[700px]:min-h-[6.75rem]">
        <h2 className="type-title">
          <Phrases>{title ?? t.describeQuake(quake)}</Phrases>
        </h2>
        <p className="mt-1.5 max-w-[46ch] text-soft">{t.describeDetails(quake, city)}</p>
      </div>
      <div className="flex flex-wrap gap-x-6">
        {href && (
          <Link href={href} className={buttonStyle({ kind: "text" })}>
            {t.common.open}
          </Link>
        )}
        <Button kind="text" isOff={!onEarlier} onClick={onEarlier}>
          {t.common.earlier}
        </Button>
        <Button kind="text" isOff={!onLater} onClick={onLater}>
          {t.common.later}
        </Button>
      </div>
    </div>
  );
}
