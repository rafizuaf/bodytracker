"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";

import {
  saveProfileAction,
  type ActionState,
} from "@/lib/actions/measurements";
import type { Profile } from "@/lib/db/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const initial: ActionState = {};

const SEX_ITEMS = {
  unset: "Prefer not to say",
  male: "Male",
  female: "Female",
  other: "Other",
} as const;

export function SettingsForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState(saveProfileAction, initial);
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [sex, setSex] = useState(profile.sex ?? "unset");
  const [birthDate, setBirthDate] = useState(profile.birthDate ?? "");

  useEffect(() => {
    setHeightCm(String(profile.heightCm));
    setSex(profile.sex ?? "unset");
    setBirthDate(profile.birthDate ?? "");
  }, [profile.heightCm, profile.sex, profile.birthDate]);

  useEffect(() => {
    if (state.success) toast.success(state.success);
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Body profile</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={action}>
          <input
            type="hidden"
            name="sex"
            value={sex === "unset" ? "" : sex}
          />
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="heightCm">Height (cm)</FieldLabel>
              <Input
                id="heightCm"
                name="heightCm"
                type="number"
                step="0.1"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                required
                className="tabular-num"
              />
              <FieldDescription>
                Used to recompute BMI / FFMI when device values are missing.
              </FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="sex">Sex</FieldLabel>
              <Select
                value={sex}
                onValueChange={(v) => {
                  if (v) setSex(v);
                }}
                items={SEX_ITEMS}
              >
                <SelectTrigger id="sex" className="w-full">
                  <SelectValue placeholder="Prefer not to say" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unset">Prefer not to say</SelectItem>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="birthDate">Birth date</FieldLabel>
              <Input
                id="birthDate"
                name="birthDate"
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
              />
              <FieldDescription>
                Used for age-adjusted reference ranges and context notes.
              </FieldDescription>
            </Field>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save profile"}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
