import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <p className="font-display text-8xl font-extrabold text-accent">404</p>
        <h1 className="mt-2 font-display text-3xl font-bold uppercase tracking-wide">Off the pitch</h1>
        <p className="mt-2 text-sm text-muted">That page doesn&apos;t exist.</p>
        <Button asChild variant="white" className="mt-6">
          <Link href="/">Back to Match Centre</Link>
        </Button>
      </div>
    </main>
  );
}
