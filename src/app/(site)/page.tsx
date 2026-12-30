import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Demo } from "./demo";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 overflow-x-clip">
        <section className="mx-auto w-full max-w-[88rem] px-4 pt-12 sm:px-6 sm:pt-20">
          <h1 className="max-w-4xl text-5xl leading-[1.02] font-bold tracking-[-0.03em] sm:text-7xl lg:text-8xl">
            Stop texting “the bit after the drop”.
          </h1>
          <div className="mt-8 max-w-xl">
            <p className="text-lg text-muted-foreground sm:text-xl">
              Upload your track and send one link. Friends and producers comment
              on the exact second they mean, and you answer right there.
            </p>
            <Button asChild size="lg" className="mt-8 h-13 px-7 text-base">
              <Link href="/projects">Upload a track</Link>
            </Button>
          </div>
        </section>

        <Demo />

        <section className="mx-auto grid w-full max-w-[88rem] gap-8 px-4 pt-10 pb-20 sm:grid-cols-3 sm:px-6">
          <Fact title="Upload the bounce">
            MP3, WAV, AAC or M4A, up to 300 MB. When the next mix is ready, add
            it to the same project as a new version.
          </Fact>
          <Fact title="Send the link">
            Each project has one private link that opens on the newest version.
            Anyone you give it to can listen without an account.
          </Fact>
          <Fact title="Talk about 1:32">
            Commenting takes an email and a code. Click any comment to hear the
            moment it’s about.
          </Fact>
        </section>
      </main>
    </>
  );
}

function Fact({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-2 text-muted-foreground">{children}</p>
    </div>
  );
}
