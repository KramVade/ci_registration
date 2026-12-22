"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { collection, doc, getDocs, query, writeBatch } from "firebase/firestore";
import { ArrowLeft, Download, FileText, Shuffle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth-context";
import { db } from "@/lib/firebase";
import { exportFamilyListsToWord } from "@/lib/export-word";
import {
  getRegistrationCollectionName,
  type RegistrationYear,
} from "@/lib/registration-collections";

type Attendee = {
  id: string;
  pangalan: string;
  email?: string;
  contactNumber?: string;
  localChurch?: string;
  familyNumber?: number;
};

type FamilyAssignmentsPageProps = {
  year: RegistrationYear;
};

function shuffle<T>(items: T[]): T[] {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

function csvCell(value: string | undefined): string {
  return `"${(value ?? "").replace(/"/g, '""')}"`;
}

export function FamilyAssignmentsPage({ year }: FamilyAssignmentsPageProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const collectionName = getRegistrationCollectionName(year);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [familyCount, setFamilyCount] = useState("1");
  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exportingWord, setExportingWord] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAttendees = useCallback(async (showLoading = true) => {
    if (showLoading) setLoadingData(true);

    try {
      const snapshot = await getDocs(query(collection(db, collectionName)));
      const loadedAttendees = snapshot.docs.map((attendeeDoc) => {
        const data = attendeeDoc.data();
        return {
          id: attendeeDoc.id,
          pangalan: typeof data.pangalan === "string" ? data.pangalan : "",
          email: typeof data.email === "string" ? data.email : "",
          contactNumber: typeof data.contactNumber === "string" ? data.contactNumber : "",
          localChurch: typeof data.localChurch === "string" ? data.localChurch : "",
          familyNumber:
            typeof data.familyNumber === "number" ? data.familyNumber : undefined,
        };
      });

      setAttendees(loadedAttendees);
      const highestFamilyNumber = loadedAttendees.reduce(
        (highest, attendee) => Math.max(highest, attendee.familyNumber ?? 0),
        0
      );
      setFamilyCount(
        String(
          highestFamilyNumber ||
            Math.max(1, Math.min(4, loadedAttendees.length))
        )
      );
    } catch (loadError) {
      console.error("Error loading attendees for family assignment:", loadError);
      setError("Could not load attendees. Check the Firebase configuration and Firestore access.");
    } finally {
      if (showLoading) setLoadingData(false);
    }
  }, [collectionName]);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (user) {
      setError(null);
      void loadAttendees();
    }
  }, [user, loadAttendees]);

  const families = useMemo(() => {
    const grouped = new Map<number, Attendee[]>();
    for (const attendee of attendees) {
      if (!attendee.familyNumber) continue;
      const family = grouped.get(attendee.familyNumber) ?? [];
      family.push(attendee);
      grouped.set(attendee.familyNumber, family);
    }

    return [...grouped.entries()].sort(([first], [second]) => first - second);
  }, [attendees]);

  const unassignedAttendees = attendees.filter((attendee) => !attendee.familyNumber);
  const allAssigned = attendees.length > 0 && unassignedAttendees.length === 0;
  const parsedFamilyCount = Number(familyCount);
  const validFamilyCount =
    Number.isInteger(parsedFamilyCount) &&
    parsedFamilyCount >= 1 &&
    parsedFamilyCount <= attendees.length;

  const createFamilies = async () => {
    if (!validFamilyCount) {
      setError(`Enter a number of families between 1 and ${attendees.length}.`);
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const shuffledAttendees = shuffle(attendees);
      const assignments = shuffledAttendees.map((attendee, index) => ({
        ...attendee,
        familyNumber: (index % parsedFamilyCount) + 1,
      }));

      for (let start = 0; start < assignments.length; start += 450) {
        const batch = writeBatch(db);
        const chunk = assignments.slice(start, start + 450);
        for (const attendee of chunk) {
          batch.update(doc(db, collectionName, attendee.id), {
            familyNumber: attendee.familyNumber,
          });
        }
        await batch.commit();
      }

      setAttendees(assignments);
    } catch (saveError) {
      console.error("Error saving family assignments:", saveError);
      await loadAttendees(false);
      setError("Could not save all family assignments. Refresh the list and check Firestore access.");
    } finally {
      setSaving(false);
    }
  };

  const exportFamilies = () => {
    if (!allAssigned) return;

    const rows = [
      ["Family", "Attendee Name", "Email", "Contact Number", "Local Church"],
      ...[...attendees]
        .sort(
          (first, second) =>
            (first.familyNumber ?? 0) - (second.familyNumber ?? 0) ||
            first.pangalan.localeCompare(second.pangalan)
        )
        .map((attendee) => [
          `Family ${attendee.familyNumber}`,
          attendee.pangalan,
          attendee.email ?? "",
          attendee.contactNumber ?? "",
          attendee.localChurch ?? "",
        ]),
    ];
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `families_${year}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportFamiliesToWord = async () => {
    if (!allAssigned) return;

    const lists = families
      .map(([familyNumber, members]) => ({
        title: `Family ${familyNumber}`,
        names: members
          .map((member) => member.pangalan.trim())
          .filter(Boolean)
          .sort((first, second) => first.localeCompare(second, "fil")),
      }))
      .filter((family) => family.names.length > 0);

    if (lists.length === 0) {
      setError("There are no names to export.");
      return;
    }

    setExportingWord(true);
    setError(null);
    try {
      await exportFamilyListsToWord(
        lists,
        `families_${year}_${new Date().toISOString().slice(0, 10)}.docx`
      );
    } catch (exportError) {
      console.error("Error exporting families to Word:", exportError);
      setError("Could not export the family list to Word.");
    } finally {
      setExportingWord(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto space-y-6 p-4 md:p-8">
      <Button asChild variant="outline">
        <Link href="/dashboard">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Create Families - {year}</CardTitle>
          <CardDescription>
            Randomly distribute {year} attendees as evenly as possible. Assignments are saved to each registration.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="w-full space-y-2 sm:max-w-xs">
              <label htmlFor="family-count" className="text-sm font-medium">
                Number of families
              </label>
              <Input
                id="family-count"
                type="number"
                min={1}
                max={attendees.length}
                value={familyCount}
                onChange={(event) => setFamilyCount(event.target.value)}
                disabled={loadingData || saving || attendees.length === 0}
              />
            </div>
            <Button
              onClick={createFamilies}
              disabled={loadingData || saving || attendees.length === 0 || !validFamilyCount}
            >
              <Shuffle className="mr-2 h-4 w-4" />
              {saving ? "Saving Families..." : allAssigned ? "Regenerate Families" : "Create Families"}
            </Button>
            <Button onClick={exportFamilies} variant="outline" disabled={!allAssigned || saving}>
              <Download className="mr-2 h-4 w-4" />
              Export as CSV
            </Button>
            <Button
              onClick={exportFamiliesToWord}
              variant="outline"
              disabled={!allAssigned || saving || exportingWord}
            >
              <FileText className="mr-2 h-4 w-4" />
              {exportingWord ? "Exporting..." : "Export as Word"}
            </Button>
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          {loadingData ? (
            <p className="py-6 text-center text-muted-foreground">Loading attendees...</p>
          ) : attendees.length === 0 ? (
            <p className="py-6 text-center text-muted-foreground">
              No attendees are registered for {year}.
            </p>
          ) : families.length === 0 ? (
            <p className="py-6 text-center text-muted-foreground">
              Choose the number of families, then select “Create Families” to assign attendees.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {families.map(([familyNumber, members]) => (
                <Card key={familyNumber}>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Family {familyNumber}</CardTitle>
                    <CardDescription>
                      {members.length} attendee{members.length === 1 ? "" : "s"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2 text-sm">
                      {members.map((member) => (
                        <li key={member.id}>{member.pangalan || "Unnamed attendee"}</li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
              {unassignedAttendees.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Unassigned</CardTitle>
                    <CardDescription>{unassignedAttendees.length} attendee(s)</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2 text-sm">
                      {unassignedAttendees.map((member) => (
                        <li key={member.id}>{member.pangalan || "Unnamed attendee"}</li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
