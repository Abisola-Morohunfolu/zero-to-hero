import { jsx, jsxs } from "react/jsx-runtime";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthMessages, EmailDivider, Field, SocialButtons } from "./shared";
function SignupForm({
  activeErrorMessage,
  authOutcome,
  isRecruiter,
  onSubmit,
  submitLabel
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({
    defaultValues: {
      firstName: "",
      lastName: "",
      organizationName: "",
      email: "",
      password: ""
    },
    shouldUnregister: true
  });
  return /* @__PURE__ */ jsxs("form", { className: "space-y-6", onSubmit: handleSubmit(onSubmit), children: [
    /* @__PURE__ */ jsx(SocialButtons, {}),
    /* @__PURE__ */ jsx(EmailDivider, {}),
    /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "grid gap-4 sm:grid-cols-2", children: [
        /* @__PURE__ */ jsx(Field, { error: errors.firstName?.message, label: "First name", children: /* @__PURE__ */ jsx(Input, { placeholder: "John", ...register("firstName") }) }),
        /* @__PURE__ */ jsx(Field, { error: errors.lastName?.message, label: "Last name", children: /* @__PURE__ */ jsx(Input, { placeholder: "Doe", ...register("lastName") }) })
      ] }),
      isRecruiter ? /* @__PURE__ */ jsx(Field, { error: errors.organizationName?.message, label: "Company name", children: /* @__PURE__ */ jsx(
        Input,
        {
          placeholder: "Acme Talent",
          ...register("organizationName", {
            required: "Enter your company or organization name to continue.",
            validate: (value) => value.trim().length > 0 || "Enter your company or organization name to continue."
          })
        }
      ) }) : null,
      /* @__PURE__ */ jsx(Field, { error: errors.email?.message, label: "Email address", children: /* @__PURE__ */ jsx(
        Input,
        {
          placeholder: "name@company.com",
          type: "email",
          ...register("email", {
            required: "Enter your email address.",
            validate: (value) => value.trim().length > 0 || "Enter your email address."
          })
        }
      ) }),
      /* @__PURE__ */ jsx(Field, { error: errors.password?.message, hint: "Min. 8 characters with at least one number.", label: "Password", children: /* @__PURE__ */ jsx(
        Input,
        {
          placeholder: "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022",
          type: "password",
          ...register("password", {
            required: "Enter your password."
          })
        }
      ) })
    ] }),
    /* @__PURE__ */ jsx(
      Button,
      {
        className: "h-[57px] w-full rounded-[4px] bg-[#b27c17] text-base font-normal text-white shadow-[0_10px_15px_-3px_rgba(178,124,23,0.1),0_4px_6px_-4px_rgba(178,124,23,0.1)] hover:bg-[#9b6c15]",
        disabled: isSubmitting,
        type: "submit",
        children: isSubmitting ? "Creating account..." : submitLabel
      }
    ),
    /* @__PURE__ */ jsx(AuthMessages, { activeErrorMessage, authOutcome })
  ] });
}
export {
  SignupForm
};
