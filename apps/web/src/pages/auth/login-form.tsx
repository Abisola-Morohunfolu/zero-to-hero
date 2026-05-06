import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { AuthMessages, EmailDivider, Field, SocialButtons, type AuthOutcome } from "./shared";

export type LoginFormValues = {
  email: string;
  password: string;
};

export function LoginForm({
  activeErrorMessage,
  authOutcome,
  onSubmit,
  submitLabel,
}: {
  activeErrorMessage: string | null;
  authOutcome: AuthOutcome | null;
  onSubmit: (values: LoginFormValues) => Promise<void>;
  submitLabel: string;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    defaultValues: {
      email: "",
      password: "",
    },
  });

  return (
    <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
      <SocialButtons />
      <EmailDivider />

      <div className="space-y-4">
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

        <Field error={errors.password?.message} label="Password">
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
        {isSubmitting ? "Logging in..." : submitLabel}
      </Button>

      <AuthMessages activeErrorMessage={activeErrorMessage} authOutcome={authOutcome} />
    </form>
  );
}
