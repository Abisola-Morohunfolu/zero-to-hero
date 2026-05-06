import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { AuthMessages, EmailDivider, Field, SocialButtons, type AuthOutcome } from "./shared";

export type SignupFormValues = {
  firstName: string;
  lastName: string;
  organizationName: string;
  email: string;
  password: string;
};

export function SignupForm({
  activeErrorMessage,
  authOutcome,
  isRecruiter,
  onSubmit,
  submitLabel,
}: {
  activeErrorMessage: string | null;
  authOutcome: AuthOutcome | null;
  isRecruiter: boolean;
  onSubmit: (values: SignupFormValues) => Promise<void>;
  submitLabel: string;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    defaultValues: {
      firstName: "",
      lastName: "",
      organizationName: "",
      email: "",
      password: "",
    },
    shouldUnregister: true,
  });

  return (
    <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
      <SocialButtons />
      <EmailDivider />

      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field error={errors.firstName?.message} label="First name">
            <Input placeholder="John" {...register("firstName")} />
          </Field>
          <Field error={errors.lastName?.message} label="Last name">
            <Input placeholder="Doe" {...register("lastName")} />
          </Field>
        </div>

        {isRecruiter ? (
          <Field error={errors.organizationName?.message} label="Company name">
            <Input
              placeholder="Acme Talent"
              {...register("organizationName", {
                required: "Enter your company or organization name to continue.",
                validate: (value) =>
                  value.trim().length > 0 || "Enter your company or organization name to continue.",
              })}
            />
          </Field>
        ) : null}

        <Field error={errors.email?.message} label="Email address">
          <Input
            placeholder="name@company.com"
            type="email"
            {...register("email", {
              required: "Enter your email address.",
              validate: (value) => value.trim().length > 0 || "Enter your email address.",
            })}
          />
        </Field>

        <Field error={errors.password?.message} hint="Min. 8 characters with at least one number." label="Password">
          <Input
            placeholder="••••••••"
            type="password"
            {...register("password", {
              required: "Enter your password.",
            })}
          />
        </Field>
      </div>

      <Button
        className="h-[57px] w-full rounded-[4px] bg-[#b27c17] text-base font-normal text-white shadow-[0_10px_15px_-3px_rgba(178,124,23,0.1),0_4px_6px_-4px_rgba(178,124,23,0.1)] hover:bg-[#9b6c15]"
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting ? "Creating account..." : submitLabel}
      </Button>

      <AuthMessages activeErrorMessage={activeErrorMessage} authOutcome={authOutcome} />
    </form>
  );
}
