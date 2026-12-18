import { Suspense } from "react";
import { DotYear } from "@/components/dot-year";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={null}>
        <DotYear />
      </Suspense>
    </main>
  );
}
