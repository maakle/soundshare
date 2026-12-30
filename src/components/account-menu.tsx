"use client";

import { LogOut } from "lucide-react";
import { useSignOut } from "@/components/sign-out-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { initials } from "@/lib/utils";

export function AccountMenu({ name }: { name: string }) {
  const { pending, signOut } = useSignOut();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        title={name}
        className="flex h-10 w-full items-center gap-2 rounded-xl px-1.5 text-left text-sm font-medium transition-colors hover:bg-card data-[state=open]:bg-card"
      >
        <span
          aria-hidden
          className="grid size-7 shrink-0 place-items-center rounded-full bg-foreground text-[0.6875rem] font-bold text-background"
        >
          {initials(name)}
        </span>
        <span className="truncate collapsed:sr-only">{name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align="start"
        className="w-(--radix-dropdown-menu-trigger-width)"
      >
        <DropdownMenuItem
          disabled={pending}
          onSelect={(event) => {
            // Stays open until the page changes, or to try again.
            event.preventDefault();
            void signOut();
          }}
        >
          <LogOut aria-hidden />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
