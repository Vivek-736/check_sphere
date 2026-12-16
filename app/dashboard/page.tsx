import { UserButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";

export default async function DashboardPage() {
  const { userId } = await auth.protect();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="flex w-full max-w-2xl flex-col items-center gap-6 rounded-xl border bg-card p-8 text-center shadow-sm">
        <div className="flex w-full items-center justify-between">
          <span className="text-sm font-medium text-muted-foreground">
            CheckSphere Dashboard
          </span>
          <UserButton />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">
          3D Chess Multiplayer Arena
        </h1>
        <p className="text-muted-foreground">
          Signed in as{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
            {userId}
          </code>
          . Your 3D chessboard, matchmaking, and live games will live here.
        </p>
      </div>
    </main>
  );
}