import Image from "next/image";

export function AppLoader({ label = "Loading CheckSphere..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-full w-full flex-1 flex-col items-center justify-center gap-4 bg-background text-foreground"
    >
      <div className="relative flex size-16 items-center justify-center">
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-border border-t-amber-500" />
        <Image
          src="/logo.svg"
          alt="CheckSphere"
          width={40}
          height={40}
          priority
        />
      </div>
      <p className="text-sm font-medium tracking-wide text-muted-foreground">
        {label}
      </p>
    </div>
  );
}