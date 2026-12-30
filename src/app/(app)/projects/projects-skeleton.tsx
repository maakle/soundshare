import { Waveform } from "@/components/waveform";
import { cn } from "@/lib/utils";

const PEAKS = Array.from({ length: 200 }, (_, index) =>
  Math.round(45 + 30 * Math.sin(index / 9) * Math.sin(index / 31) + 15 * Math.sin(index * 2.4)),
);

/** The shape of the project list, shown while it loads. */
export function ProjectsSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading your projects</span>
      <div aria-hidden className="motion-safe:animate-pulse">
        <div className="mt-8 rounded-2xl border border-dashed border-input p-6">
          <Line className="h-3.5 w-24" />
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <div className="h-11 flex-1 rounded-xl bg-card max-sm:flex-none" />
            <div className="h-11 rounded-full bg-muted sm:w-40" />
          </div>
          <Line className="mt-3 h-5 w-72 max-w-full" />
        </div>
        <ul className="mt-10 space-y-3">
          {["w-48", "w-64", "w-40"].map((width) => (
            <li
              key={width}
              className="flex flex-col gap-x-6 gap-y-4 rounded-2xl bg-card p-5 sm:flex-row sm:items-center"
            >
              <div className="grid min-w-0 flex-1 items-center gap-x-6 gap-y-3 sm:grid-cols-[1fr_1.2fr]">
                <div className="space-y-2">
                  <Line className={cn("h-5 max-w-full", width)} />
                  <Line className="h-4 w-52 max-w-full" />
                </div>
                <Waveform peaks={PEAKS} className="h-12 text-wave" />
              </div>
              <div className="h-9 w-40 shrink-0 rounded-full bg-muted" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Line({ className }: { className: string }) {
  return <div className={cn("rounded-full bg-muted", className)} />;
}
