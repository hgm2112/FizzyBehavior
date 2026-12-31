import { SodaCanSticker } from "@/components/collection/soda-can-sticker";
import { FountainSticker } from "@/components/collection/fountain-sticker";
import { BottleSticker } from "@/components/collection/bottle-sticker";
import { GlassBottleSticker } from "@/components/collection/glass-bottle-sticker";

export function PopTypeSticker({
  type,
  color,
  className,
  title,
}: {
  type: string;
  color: string;
  className?: string;
  title?: string;
}) {
  if (type === "Fountain") {
    return <FountainSticker color={color} className={className} title={title} />;
  }
  if (type === "Glass Bottle") {
    return <GlassBottleSticker color={color} className={className} title={title} />;
  }
  if (type === "Plastic Bottle") {
    return <BottleSticker color={color} className={className} title={title} />;
  }
  return <SodaCanSticker color={color} className={className} title={title} />;
}
