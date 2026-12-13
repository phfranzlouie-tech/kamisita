import { ShirtSVG } from "./ShirtSVG";
import type { CartItem } from "@/lib/cart";
export function CartThumb({ item, className = "h-24 w-24" }: { item: CartItem["view"] & { placements: CartItem["input"]["placements"] }; className?: string }) {
  const view = item.placements.some((p) => p.area === "front") ? "front" : item.placements[0].area;
  return <ShirtSVG shape={item.shape} color={item.colorHex} view={view} designUrl={item.designUrl} placements={item.placements} className={className} />;
}
