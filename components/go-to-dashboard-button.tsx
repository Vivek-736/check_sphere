"use client";

import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function GoToDashboardButton() {
  const { isSignedIn, isLoaded } = useAuth();
  const router = useRouter();

  function handleClick() {
    if (!isLoaded) return;
    router.push(isSignedIn ? "/dashboard" : "/sign-in");
  }

  return (
    <Button size="lg" onClick={handleClick} disabled={!isLoaded}>
      Go to Dashboard
    </Button>
  );
}