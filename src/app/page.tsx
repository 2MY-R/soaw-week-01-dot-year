import { Suspense } from "react";
import { DotYear } from "@/components/dot-year";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col bg-[radial-gradient(ellipse_at_top,_#f4f6f8_0%,_#e8ecef_50%,_#dfe5ea_100%)]">
      <Suspense fallback={null}>
        <DotYear />
      </Suspense>
    </main>
  );
}
