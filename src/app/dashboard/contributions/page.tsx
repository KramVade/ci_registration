import { redirect } from "next/navigation";
import { ManageContributionsPage } from "@/components/manage-contributions-page";
import type { RegistrationYear } from "@/lib/registration-collections";

type ContributionsPageProps = {
  searchParams: Promise<{ year?: string }>;
};

export default async function ContributionsPage({
  searchParams,
}: ContributionsPageProps) {
  const { year: requestedYear = "2026" } = await searchParams;
  if (requestedYear !== "2025" && requestedYear !== "2026") {
    redirect("/dashboard");
  }

  const year: RegistrationYear = requestedYear;
  return <ManageContributionsPage year={year} />;
}
