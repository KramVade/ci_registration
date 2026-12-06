export type RegistrationYear = "2025" | "2026";

export function getRegistrationCollectionName(year: RegistrationYear): string {
  return year === "2025" ? "registrations" : "registrations_2026";
}
