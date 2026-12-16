import Image from "next/image";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-8 text-foreground">
      <div className="flex max-w-md flex-col items-center gap-6 text-center">
        <Image
          src="/logo.svg"
          alt="CheckSphere logo"
          width={56}
          height={56}
          priority
        />
        <span className="rounded-full border px-3 py-1 text-xs font-medium tracking-wider text-amber-500">
          404 · OFF THE BOARD
        </span>
        <h1 className="text-4xl font-semibold tracking-tight">
          Square Not Found
        </h1>
        <p className="text-muted-foreground">
          That move leads off the board. Head back to the home arena or jump
          into your dashboard.
        </p>
        <div className="flex items-center gap-3">
          <Link href="/" className={buttonVariants({ size: "lg" })}>
            Return Home
          </Link>
          <Link
            href="/dashboard"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}