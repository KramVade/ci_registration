import Image from "next/image";
import Link from "next/link";
import posterImage from "@/images/hero-background-2026.png";
import { Button } from "@/components/ui/button";

export function HeroSection() {
  return (
    <section
      id="hero"
      className="relative flex min-h-[calc(100svh-7rem)] w-full flex-col items-center justify-center gap-6 overflow-hidden bg-cover bg-center py-8"
      style={{ backgroundImage: `url(${posterImage.src})` }}
    >
      <div className="absolute inset-0 bg-primary/50" />
      <div className="relative z-10 flex w-full flex-col items-center gap-6 px-4">
        <h1 className="text-xl font-bold text-primary-foreground sm:text-2xl md:text-3xl">
          Christmas Institute 2026
        </h1>
        <div className="font-boxtoon saligan-title flex max-w-full items-center justify-center text-[clamp(3.5rem,18vw,10rem)] leading-none">
          <span>S</span>
          <span>A</span>
          <span>L</span>
          <span>I</span>
          <span>G</span>
          <span>A</span>
          <span>N</span>
        </div>
        <p className="max-w-3xl text-center text-lg text-primary-foreground">
          "By the grace God has given me, I laid a foundation as a wise builder, and someone else is building on it. Each one should build with care. For no one can lay any foundation other than the one already laid, which is Jesus Christ." - 1 Corinthians 3:10-11
        </p>
        <div className="flex flex-col justify-center gap-4 sm:flex-row">
          <Button asChild size="lg" className="bg-accent text-accent-foreground hover:bg-destructive">
            <Link href="/register">Register Now</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="border-primary-foreground text-black hover:bg-primary-foreground hover:text-primary">
            <Link href="/rules">See the CI Rules</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}