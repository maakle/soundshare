import type { UploadState } from "./use-audio-upload";

export function UploadProgress({
  state,
}: {
  state: Exclude<UploadState, { step: "idle" }>;
}) {
  const percent =
    state.step === "uploading" ? state.percent : state.step === "saving" ? 100 : 0;
  const label = {
    reading: "Reading the waveform…",
    uploading: "Uploading. Keep this page open.",
    saving: "Almost done…",
  }[state.step];

  return (
    <div>
      <p className="truncate font-semibold">{state.fileName}</p>
      <p role="status" className="text-muted-foreground">
        {label}
      </p>
      <div
        role="progressbar"
        aria-label="Upload progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        className="mt-4 h-2 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width]"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
