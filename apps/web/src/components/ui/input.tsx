import * as React from "react";

import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, type, ...props }, ref) => {
  return (
    <input
      className={cn(
        "flex h-11 w-full rounded-none border border-[#e8e2d7] bg-white px-4 py-2 text-base text-[#1e1b15] shadow-none outline-none transition-colors placeholder:text-[#6b7280] focus:border-[#b27c17] focus:ring-2 focus:ring-[#b27c17]/15",
        className,
      )}
      ref={ref}
      type={type}
      {...props}
    />
  );
});
Input.displayName = "Input";

export { Input };
