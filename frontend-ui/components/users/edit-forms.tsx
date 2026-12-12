"use client"; // passes functions to ProfileForm, which a Server Component can't

import { TextAreaField, TextField } from "@/components/ui/text-field";
import { MAX_ABOUT_ME, MIN_PASSWORD } from "@/lib/account-rules";
import { saveDetails, saveEmail, savePassword } from "@/lib/actions/profile";
import type { ProfileDetails } from "@/lib/api/users";
import { ProfileForm } from "./profile-form";

export function DetailsForm({ details }: { details: ProfileDetails }) {
  return (
    <ProfileForm
      title="Details"
      intro="Everyone can see these."
      button="Save details"
      saved={{ title: "Details saved.", text: "Your profile shows them now." }}
      action={saveDetails}
      keepsDraft
    >
      {({ errors, values }) => {
        const field = (name: keyof ProfileDetails) => ({
          name,
          defaultValue: values?.[name] ?? details[name] ?? "",
          error: errors[name],
        });
        return (
          <>
            <TextField
              label="Name"
              autoComplete="name"
              hint="Shown next to your questions and answers."
              {...field("name")}
            />
            <Row>
              <TextField
                label="Position"
                autoComplete="organization-title"
                {...field("position")}
              />
              <TextField label="Location" {...field("location")} />
            </Row>
            <TextAreaField
              label="About me"
              rows={5}
              hint={`Plain text, up to ${MAX_ABOUT_ME.toLocaleString("en")} characters.`}
              {...field("about_me")}
            />
            <TextField
              label="Website"
              type="url"
              autoComplete="url"
              hint="A full address, like https://example.com."
              {...field("website")}
            />
            <Row>
              <TextField
                label="GitHub username"
                autoComplete="off"
                autoCapitalize="none"
                {...field("github")}
              />
              <TextField
                label="X username"
                autoComplete="off"
                autoCapitalize="none"
                {...field("x")}
              />
            </Row>
          </>
        );
      }}
    </ProfileForm>
  );
}

export function EmailForm({ email }: { email: string }) {
  return (
    <ProfileForm
      title="Email"
      intro="You log in with it. Nobody else can see it."
      button="Save email"
      saved={{ title: "Email saved.", text: "Use it the next time you log in." }}
      action={saveEmail}
    >
      {({ errors, values }) => (
        <>
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            defaultValue={values?.email ?? email}
            error={errors.email}
          />
          <TextField
            label="Current password"
            name="password"
            type="password"
            autoComplete="current-password"
            hint="To check that it is really you."
            error={errors.password}
          />
        </>
      )}
    </ProfileForm>
  );
}

export function PasswordForm() {
  return (
    <ProfileForm
      title="Password"
      intro="You stay logged in after changing it."
      button="Change password"
      saved={{
        title: "Password changed.",
        text: "Use the new one the next time you log in.",
      }}
      action={savePassword}
    >
      {({ errors }) => (
        <>
          <TextField
            label="Current password"
            name="old_password"
            type="password"
            autoComplete="current-password"
            error={errors.old_password}
          />
          <Row>
            <TextField
              label="New password"
              name="password"
              type="password"
              autoComplete="new-password"
              hint={`At least ${MIN_PASSWORD} characters.`}
              error={errors.password}
            />
            <TextField
              label="Confirm new password"
              name="confirm"
              type="password"
              autoComplete="new-password"
              error={errors.confirm}
            />
          </Row>
        </>
      )}
    </ProfileForm>
  );
}

/** Two fields side by side, or below each other on a phone. */
function Row({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2">{children}</div>
  );
}
