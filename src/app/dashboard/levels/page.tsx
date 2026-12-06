import { redirect } from "next/navigation";
import { AttendanceLevelsPage } from "@/components/attendance-levels-page";
import type { RegistrationYear } from "@/lib/registration-collections";

type LevelsPageProps = {
  searchParams: Promise<{ year?: string }>;
};

export default async function LevelsPage({ searchParams }: LevelsPageProps) {
  const { year: requestedYear = "2026" } = await searchParams;
  if (requestedYear !== "2025" && requestedYear !== "2026") {
    redirect("/dashboard");
  }

  const year: RegistrationYear = requestedYear;
  return <AttendanceLevelsPage year={year} />;
}
