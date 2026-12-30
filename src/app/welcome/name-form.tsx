"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveName } from "@/server/actions";

export function NameForm({ next }: { next: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(formData: FormData) {
    startTransition(async () => {
      const result = await saveName(String(formData.get("name")));
      if (result.ok) router.replace(next);
      else setError(result.error);
    });
  }

  return (
    <form action={submit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          name="name"
          required
          autoFocus
          maxLength={60}
          autoComplete="nickname"
          aria-describedby="name-hint"
          className="h-11 bg-card"
        />
        <p id="name-hint" className="text-sm text-muted-foreground">
          Shown next to your tracks and comments. An artist name is fine.
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-danger-text">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        Continue
      </Button>
    </form>
  );
}
