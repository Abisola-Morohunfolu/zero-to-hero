import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-[12px] px-4 py-[3px] text-[0.75rem] font-semibold uppercase tracking-[0.16em]",
  {
    variants: {
      variant: {
        default: "bg-[#adeef2] text-[#2b6e72]",
        secondary: "bg-[#e8e2d7] text-[#43474b]",
        outline: "border border-[#c4c7cb] bg-transparent text-[#43474b]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
