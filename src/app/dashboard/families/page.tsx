import { redirect } from "next/navigation";
import { FamilyAssignmentsPage } from "@/components/family-assignments-page";
import type { RegistrationYear } from "@/lib/registration-collections";

type FamiliesPageProps = {
  searchParams: Promise<{ year?: string }>;
};

export default async function FamiliesPage({ searchParams }: FamiliesPageProps) {
  const { year: requestedYear = "2026" } = await searchParams;
  if (requestedYear !== "2025" && requestedYear !== "2026") {
    redirect("/dashboard");
  }

  const year: RegistrationYear = requestedYear;
  return <FamilyAssignmentsPage year={year} />;
}
