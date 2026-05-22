import { Suspense, lazy, useEffect, useState } from "react";
import { InlineErrorBoundary } from "@/components/InlineErrorBoundary";
import type { PureLeafletMapProps } from "./PureLeafletMap";

const PureLeafletMapLazy = lazy(() => import("./PureLeafletMap"));

const Loading = ({ className = "" }: { className?: string }) => (
  <div className={`relative ${className} bg-muted flex items-center justify-center`} style={{ minHeight: "300px" }}>
    <div className="text-muted-foreground text-sm">Loading map...</div>
  </div>
);

export default function SafeLeafletMap(props: PureLeafletMapProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <Loading className={props.className} />;

  return (
    <InlineErrorBoundary
      fallback={
        <div className={`relative ${props.className ?? ""} bg-muted p-4`} style={{ minHeight: "300px" }}>
          <p className="text-sm font-medium text-foreground">Map unavailable</p>
          <p className="mt-1 text-xs text-muted-foreground">The dashboard will still work without the map.</p>
        </div>
      }
    >
      <Suspense fallback={<Loading className={props.className} />}>
        <PureLeafletMapLazy {...props} />
      </Suspense>
    </InlineErrorBoundary>
  );
}
