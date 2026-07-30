import { getProfile } from "@/lib/db/dal";
import { MeasurementForm } from "@/components/forms/measurement-form";

export const metadata = { title: "New entry" };

export default async function NewEntryPage() {
  const profile = await getProfile();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          Input
        </p>
        <h1 className="font-heading text-3xl font-semibold">New entry</h1>
        <p className="text-sm text-muted-foreground">
          Paste a device readout or enter metrics by hand. Height for derived
          BMI/FFMI: {profile.heightCm} cm.
        </p>
      </div>
      <MeasurementForm heightCm={profile.heightCm} />
    </div>
  );
}
