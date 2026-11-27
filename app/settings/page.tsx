import { SettingsForm } from "@/components/settings/settings-form";

export default function SettingsPage() {
  return (
    <section className="page-shell" aria-labelledby="preferences-title">
      <p className="eyebrow">Preferences</p>
      <h1 id="preferences-title">Choose what works for you</h1>
      <p className="lede">
        Preferences are optional, combinable, and editable. They describe how you
        want information presented, not who you are.
      </p>
      <SettingsForm />
    </section>
  );
}
