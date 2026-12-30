"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

type Step = "email" | "code" | "link-sent";
type AuthError = { status: number; code?: string } | null;

function describe(error: NonNullable<AuthError>) {
  if (error.status === 429) return "Too many tries. Wait a minute, then try again.";
  if (error.code === "OTP_EXPIRED") return "That code has expired. Get a new one.";
  if (error.code === "INVALID_OTP") return "That code isn't right. Check it and try again.";
  if (error.code === "TOO_MANY_ATTEMPTS") return "Too many wrong codes. Get a new one.";
  return "Something went wrong on our side. Try again.";
}

export function SignInForm({
  next,
  googleEnabled,
  initialError,
}: {
  next: string;
  googleEnabled: boolean;
  initialError?: string;
}) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState(initialError);
  const [pending, setPending] = useState(false);

  // New accounts pick a display name there; everyone else passes straight through.
  const callbackURL = `/welcome?next=${encodeURIComponent(next)}`;
  const errorCallbackURL = `/sign-in?next=${encodeURIComponent(next)}`;

  async function run(
    request: () => Promise<{ error: AuthError }>,
    onSuccess?: () => void,
  ) {
    setPending(true);
    setError(undefined);
    const result = await request().catch(() => ({ error: { status: 0 } }));
    setPending(false);
    if (result.error) setError(describe(result.error));
    else onSuccess?.();
  }

  const sendCode = () =>
    run(
      () => authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" }),
      () => {
        setCode("");
        setStep("code");
      },
    );

  const sendLink = () =>
    run(
      () => authClient.signIn.magicLink({ email, callbackURL, errorCallbackURL }),
      () => setStep("link-sent"),
    );

  const verifyCode = () =>
    run(
      () => authClient.signIn.emailOtp({ email, otp: code }),
      // A full load, so nothing cached for the signed-out visitor survives.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      () => window.location.assign(callbackURL),
    );

  function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { submitter } = event.nativeEvent as SubmitEvent;
    void (submitter?.getAttribute("value") === "link" ? sendLink() : sendCode());
  }

  function startOver() {
    setError(undefined);
    setStep("email");
  }

  const errorMessage = error && (
    <p role="alert" className="text-sm font-medium text-danger-text">
      {error}
    </p>
  );

  if (step === "link-sent") {
    return (
      <div className="space-y-5">
        <p role="status">
          We sent a sign-in link to <strong>{email}</strong>. Open it in this
          browser within 10 minutes.
        </p>
        <Button variant="link" className="h-auto p-0" onClick={startOver}>
          Use a different email
        </Button>
      </div>
    );
  }

  if (step === "code") {
    return (
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void verifyCode();
        }}
      >
        <p>
          We sent a 6-digit code to <strong>{email}</strong>.
        </p>
        <div className="space-y-2">
          <Label htmlFor="code">Code</Label>
          <Input
            id="code"
            autoFocus
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            title="The 6 digits from the email"
            value={code}
            onChange={(event) =>
              setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            className="h-14 bg-card text-2xl font-semibold tracking-[0.4em] md:text-2xl"
          />
        </div>
        {errorMessage}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          Sign in
        </Button>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Button
            type="button"
            variant="link"
            className="h-auto p-0"
            disabled={pending}
            onClick={sendCode}
          >
            Send a new code
          </Button>
          <Button
            type="button"
            variant="link"
            className="h-auto p-0"
            onClick={startOver}
          >
            Use a different email
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-5">
      {googleEnabled && (
        <div className="border-b pb-5">
          <Button
            size="lg"
            className="w-full"
            disabled={pending}
            onClick={() =>
              run(() =>
                authClient.signIn.social({
                  provider: "google",
                  callbackURL,
                  errorCallbackURL,
                }),
              )
            }
          >
            Continue with Google
          </Button>
        </div>
      )}
      <form className="space-y-4" onSubmit={submitEmail}>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-11 bg-card"
          />
        </div>
        {errorMessage}
        <Button
          type="submit"
          value="code"
          size="lg"
          variant={googleEnabled ? "secondary" : "default"}
          className="w-full"
          disabled={pending}
        >
          Email me a code
        </Button>
        <Button
          type="submit"
          value="link"
          size="lg"
          variant="outline"
          className="w-full"
          disabled={pending}
        >
          Email me a link instead
        </Button>
      </form>
    </div>
  );
}
