import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";

export default function SignUpPage() {
  return (
    <AuthShell mode="sign-up">
      <Suspense>
        <SignUp fallbackRedirectUrl="/dashboard" />
      </Suspense>
    </AuthShell>
  );
}