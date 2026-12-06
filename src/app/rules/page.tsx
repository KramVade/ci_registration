import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RulesSection } from "@/components/sections/rules-section";

export default function RulesPage() {
  return (
    <>
      <div className="container px-4 pt-6">
        <Button asChild variant="outline">
          <Link href="/">
            <ArrowLeft aria-hidden="true" />
            Back to Home
          </Link>
        </Button>
      </div>
      <RulesSection />
    </>
  );
}
