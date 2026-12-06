import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RegistrationSection } from "@/components/sections/registration-section";

export default function RegisterPage() {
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
      <RegistrationSection />
    </>
  );
}
