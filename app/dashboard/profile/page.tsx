import { Suspense } from "react";
import { UserProfile } from "@clerk/nextjs";
import { User } from "lucide-react";
import { AppLoader } from "@/components/app-loader";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function ProfilePage() {
  return (
    <div className="space-y-6">
      <Card className="rounded-2xl border-border bg-card shadow-xs">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
              <User className="size-5" />
            </div>
            <div>
              <CardTitle>Player Profile &amp; Account</CardTitle>
              <CardDescription>
                Manage your Clerk identity, security, and linked sessions
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex justify-center overflow-x-auto py-2">
          <Suspense fallback={<AppLoader label="Loading profile..." />}>
            <UserProfile routing="hash" />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}