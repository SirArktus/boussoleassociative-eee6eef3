import { Compass } from "@/components/game/Compass";

// Boussole's compass logo, scaled down for page headers.
export function BrandMark() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative h-11 w-11 shrink-0" aria-hidden>
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 scale-[0.19] sm:scale-[0.16]">
          <Compass spinning={false} />
        </div>
      </div>
      <span className="font-display text-lg font-bold tracking-tight">
        La boussole <span className="text-gradient-sunset">associative</span>
      </span>
    </div>
  );
}
