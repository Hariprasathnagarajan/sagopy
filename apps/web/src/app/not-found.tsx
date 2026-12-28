import Link from "next/link";
import { Compass } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/glass-button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center p-6">
      <GlassCard
        variant="elevated"
        glow
        className="w-full max-w-md space-y-5 rounded-3xl p-8 text-center"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-accent shadow-glass">
          <Compass className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-glass-muted">
            404 · Not Found
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Page drifted off-beat
          </h1>
          <p className="text-sm text-glass-secondary">
            The route you requested does not exist inside Sagopy.
          </p>
        </div>
        <Link href="/" className="inline-flex">
          <GlassButton variant="accent" size="default">
            Back to Sagopy
          </GlassButton>
        </Link>
      </GlassCard>
    </div>
  );
}
