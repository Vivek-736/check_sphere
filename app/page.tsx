import Image from "next/image";
import { GoToDashboardButton } from "@/components/go-to-dashboard-button";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="flex max-w-xl flex-col items-center gap-6 text-center">
        <Image
          src="/logo.svg"
          alt="CheckSphere logo"
          width={64}
          height={64}
          priority
        />
        <span className="rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground">
          CheckSphere
        </span>
        <h1 className="text-4xl font-semibold tracking-tight">
          3D Chess Multiplayer Online
        </h1>
        <p className="text-muted-foreground">
          Application placeholder — real-time 3D chess matches, matchmaking,
          and player dashboards are coming soon.
        </p>
        <GoToDashboardButton />
      </div>
    </main>
  );
}