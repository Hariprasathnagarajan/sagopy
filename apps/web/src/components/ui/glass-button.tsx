"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@sagopy/shared";

const glassButtonVariants = cva("glass-button rounded-full", {
  variants: {
    size: {
      default: "text-sm font-medium",
      xs: "text-[11px] font-medium",
      sm: "text-xs font-medium",
      lg: "text-base font-semibold",
      icon: "h-10 w-10",
      "icon-sm": "h-8 w-8",
      "icon-lg": "h-12 w-12",
    },
    variant: {
      default: "",
      subtle: "",
      accent: "",
      danger: "",
    },
  },
  defaultVariants: {
    size: "default",
    variant: "default",
  },
});

const glassButtonTextVariants = cva(
  "glass-button-text relative flex items-center justify-center gap-1.5 select-none tracking-tight whitespace-nowrap",
  {
    variants: {
      size: {
        default: "px-5 py-2.5",
        xs: "px-3 py-1.5",
        sm: "px-4 py-2",
        lg: "px-7 py-3",
        icon: "h-10 w-10",
        "icon-sm": "h-8 w-8",
        "icon-lg": "h-12 w-12",
      },
    },
    defaultVariants: {
      size: "default",
    },
  },
);

export interface GlassButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof glassButtonVariants> {
  contentClassName?: string;
  fullWidth?: boolean;
  active?: boolean;
}

const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  (
    {
      className,
      children,
      size,
      variant = "default",
      contentClassName,
      fullWidth = false,
      active = false,
      type = "button",
      ...props
    },
    ref,
  ) => {
    return (
      <div
        className={cn(
          "glass-button-wrap rounded-full",
          fullWidth && "w-full",
          className,
        )}
        data-full={fullWidth ? "true" : undefined}
      >
        <button
          type={type}
          data-variant={variant ?? "default"}
          data-active={active ? "true" : undefined}
          className={cn(glassButtonVariants({ size, variant }))}
          ref={ref}
          {...props}
        >
          <span
            className={cn(glassButtonTextVariants({ size }), contentClassName)}
          >
            {children}
          </span>
        </button>
        <div className="glass-button-shadow rounded-full" aria-hidden="true" />
      </div>
    );
  },
);
GlassButton.displayName = "GlassButton";

export { GlassButton, glassButtonVariants };

export default GlassButton;
