"use client";

import type { ComponentProps } from "react";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type GoToDashboardButtonProps = Omit<
  ComponentProps<typeof Button>,
  "onClick" | "disabled"
> & {
  label?: string;
};

export function GoToDashboardButton({
  children,
  className,
  label = "Go to Dashboard",
  size = "lg",
  variant = "default",
  ...props
}: GoToDashboardButtonProps) {
  const { isSignedIn, isLoaded } = useAuth();
  const router = useRouter();

  function handleClick() {
    if (!isLoaded) return;
    router.push(isSignedIn ? "/dashboard" : "/sign-in");
  }

  return (
    <Button
      size={size}
      variant={variant}
      onClick={handleClick}
      disabled={!isLoaded}
      className={cn(
        "transition-transform duration-150 ease-out active:scale-[0.97]",
        className
      )}
      {...props}
    >
      {children ?? label}
    </Button>
  );
}
