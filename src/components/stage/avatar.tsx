import Image from "next/image";
import { cn, initials } from "@/lib/utils";
import type { Person } from "./types";

export function Avatar({
  person,
  className,
}: {
  person: Person;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-full text-xs font-bold text-[#14201b]",
        className,
      )}
      style={{ backgroundColor: person.color }}
    >
      {person.image ? (
        <Image
          src={person.image}
          alt=""
          fill
          unoptimized
          referrerPolicy="no-referrer"
          className="rounded-full border-2 object-cover"
          style={{ borderColor: person.color }}
        />
      ) : (
        initials(person.name)
      )}
    </span>
  );
}
