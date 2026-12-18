import { Suspense } from "react";
import { AppLoader } from "@/components/app-loader";
import { PvpArena } from "@/components/chess/pvp-arena";

export default function PvpPage() {
  return (
    <Suspense fallback={<AppLoader label="Loading PvP arena..." />}>
      <PvpArena />
    </Suspense>
  );
}