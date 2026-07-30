"use client";

import { useActionState } from "react";
import { BicepsFlexed } from "lucide-react";

import { loginAction, type LoginState } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";

const initial: LoginState = {};

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initial);

  return (
    <form action={action} className="space-y-8">
      <div className="space-y-3 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/30">
          <BicepsFlexed className="size-7" strokeWidth={2.25} />
        </div>
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Body Tracker
          </h1>
          <p className="text-sm text-muted-foreground">
            Personal composition log
          </p>
        </div>
      </div>

      <FieldGroup className="gap-6">
        <Field data-invalid={Boolean(state.error) || undefined}>
          <FieldLabel htmlFor="password" className="normal-case tracking-normal">
            Password
          </FieldLabel>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            autoFocus
            placeholder="Enter your password"
            className="rounded-lg border border-input bg-muted/40 px-3 py-2 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/25"
          />
          {state.error ? <FieldError>{state.error}</FieldError> : null}
          <FieldDescription>
            Set <code className="text-xs">APP_PASSWORD</code> in your{" "}
            <code className="text-xs">.env</code> file.
          </FieldDescription>
        </Field>
      </FieldGroup>

      <Button type="submit" className="w-full" disabled={pending} size="lg">
        {pending ? "Unlocking…" : "Unlock"}
      </Button>
    </form>
  );
}
