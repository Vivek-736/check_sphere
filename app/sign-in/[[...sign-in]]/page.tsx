import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";

export default function SignInPage() {
  return (
    <AuthShell mode="sign-in">
      <Suspense>
        <SignIn fallbackRedirectUrl="/dashboard" />
      </Suspense>
    </AuthShell>
  );
}