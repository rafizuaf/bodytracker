import { getProfile } from "@/lib/db/dal";
import { logoutAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SettingsForm } from "@/components/settings/settings-form";
import { RangeEditor } from "@/components/settings/range-editor";
import { SeedButton } from "@/components/settings/seed-button";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const profile = await getProfile();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          Profile
        </p>
        <h1 className="font-heading text-3xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Height drives derived BMI, FFMI, FMI, and waist-to-height. Default
          163.1 cm was inferred from your first device BMI.
        </p>
      </div>

      <SettingsForm profile={profile} />

      <RangeEditor profile={profile} />

      {process.env.NODE_ENV === "development" ? (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sample data</CardTitle>
          <CardDescription>
            Upsert both device readings: 13 Jul and 29 Jul 2026 (safe to re-run).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SeedButton />
        </CardContent>
      </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Session</CardTitle>
          <CardDescription>Lock the app on this device.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={logoutAction}>
            <Button type="submit" variant="outline">
              Lock / log out
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
