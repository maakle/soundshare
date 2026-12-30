import { DockedPlayer } from "@/components/player/player-bar";

/** Pages outside the app: landing, sign-in and choosing a name. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {children}
      <DockedPlayer />
    </>
  );
}
