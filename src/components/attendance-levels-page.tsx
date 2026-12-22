"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { ArrowLeft, Download, FileText, Layers, Plus, Save, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/lib/auth-context";
import { db } from "@/lib/firebase";
import { exportFamilyListsToWord } from "@/lib/export-word";
import {
  getRegistrationCollectionName,
  type RegistrationYear,
} from "@/lib/registration-collections";

const DEFAULT_UPPER_BOUNDS = [3, 5, 9];
const MAX_ATTENDANCE_COUNT = 9;
const MAX_LEVEL_COUNT = 9;

type Attendee = {
  id: string;
  pangalan: string;
  ilangBeses?: string;
  attendanceLevel?: number;
};

type AttendanceLevelsPageProps = {
  year: RegistrationYear;
};

function isValidUpperBounds(value: unknown): value is number[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_LEVEL_COUNT) {
    return false;
  }

  return (
    value[value.length - 1] === MAX_ATTENDANCE_COUNT &&
    value.every(
      (bound, index) =>
        Number.isInteger(bound) &&
        bound >= 1 &&
        bound <= MAX_ATTENDANCE_COUNT &&
        (index === 0 || bound > value[index - 1])
    )
  );
}

function getAttendanceCount(value: string | undefined): number | null {
  if (value === "9+") return MAX_ATTENDANCE_COUNT;

  const count = Number(value);
  return Number.isInteger(count) && count >= 1 && count < MAX_ATTENDANCE_COUNT
    ? count
    : null;
}

function getLevelForAttendance(
  value: string | undefined,
  upperBounds: number[]
): number | undefined {
  const count = getAttendanceCount(value);
  if (count === null) return undefined;

  const levelIndex = upperBounds.findIndex((upperBound) => count <= upperBound);
  return levelIndex < 0 ? undefined : levelIndex + 1;
}

export function AttendanceLevelsPage({ year }: AttendanceLevelsPageProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const collectionName = getRegistrationCollectionName(year);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [upperBounds, setUpperBounds] = useState(DEFAULT_UPPER_BOUNDS);
  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exportingWord, setExportingWord] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoadingData(true);
    setError(null);
    setSuccess(null);

    try {
      const [attendeeSnapshot, configSnapshot] = await Promise.all([
        getDocs(query(collection(db, collectionName))),
        getDoc(doc(db, "registrationLevelConfigs", year)),
      ]);

      setAttendees(
        attendeeSnapshot.docs.map((attendeeDoc) => {
          const data = attendeeDoc.data();
          return {
            id: attendeeDoc.id,
            pangalan: typeof data.pangalan === "string" ? data.pangalan : "",
            ilangBeses:
              typeof data.ilangBeses === "string" ? data.ilangBeses : undefined,
            attendanceLevel:
              typeof data.attendanceLevel === "number"
                ? data.attendanceLevel
                : undefined,
          };
        })
      );

      const savedBounds = configSnapshot.data()?.upperBounds;
      setUpperBounds(
        isValidUpperBounds(savedBounds) ? savedBounds : DEFAULT_UPPER_BOUNDS
      );
    } catch (loadError) {
      console.error("Error loading attendance levels:", loadError);
      setError("Could not load attendee or level data. Check Firebase configuration and Firestore access.");
    } finally {
      setLoadingData(false);
    }
  }, [collectionName, year]);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (user) void loadData();
  }, [user, loadData]);

  const levelGroups = useMemo(
    () =>
      Array.from({ length: upperBounds.length }, (_, index) => {
        const level = index + 1;
        const members = attendees.filter(
          (attendee) =>
            getLevelForAttendance(attendee.ilangBeses, upperBounds) === level
        );
        return { level, members };
      }),
    [attendees, upperBounds]
  );

  const unassignedAttendees = attendees.filter(
    (attendee) => getAttendanceCount(attendee.ilangBeses) === null
  );
  const attendeesWithInvalidCounts = attendees.filter(
    (attendee) => getAttendanceCount(attendee.ilangBeses) === null
  );
  const lastLevelStart =
    upperBounds.length > 1 ? upperBounds[upperBounds.length - 2] + 1 : 1;

  const updateUpperBound = (index: number, value: string) => {
    const nextBounds = [...upperBounds];
    nextBounds[index] = Number(value);
    setUpperBounds(nextBounds);
    setSuccess(null);
  };

  const addLevel = () => {
    if (upperBounds.length >= MAX_LEVEL_COUNT || lastLevelStart >= MAX_ATTENDANCE_COUNT) {
      return;
    }

    const splitAt = Math.floor((lastLevelStart + MAX_ATTENDANCE_COUNT) / 2);
    setUpperBounds([...upperBounds.slice(0, -1), splitAt, MAX_ATTENDANCE_COUNT]);
    setSuccess(null);
  };

  const removeLevel = () => {
    if (upperBounds.length <= 1) return;
    setUpperBounds([...upperBounds.slice(0, -2), MAX_ATTENDANCE_COUNT]);
    setSuccess(null);
  };

  const exportLevels = () => {
    const levelRange = (level: number) => {
      const index = level - 1;
      const start = index === 0 ? 1 : upperBounds[index - 1] + 1;
      const end =
        index === upperBounds.length - 1 ? "9+" : String(upperBounds[index]);
      return `${start}-${end}`;
    };

    const rows = [
      ["Event Year", "Level", "Attendance Range", "Attendee Name", "Attendance Count"],
      ...[...attendees]
        .sort((first, second) => {
          const firstLevel =
            getLevelForAttendance(first.ilangBeses, upperBounds) ?? Number.MAX_SAFE_INTEGER;
          const secondLevel =
            getLevelForAttendance(second.ilangBeses, upperBounds) ?? Number.MAX_SAFE_INTEGER;
          return firstLevel - secondLevel || first.pangalan.localeCompare(second.pangalan);
        })
        .map((attendee) => {
          const level = getLevelForAttendance(attendee.ilangBeses, upperBounds);
          return [
            year,
            level ? `Level ${level}` : "Unassigned",
            level ? levelRange(level) : "",
            attendee.pangalan || "Unnamed attendee",
            attendee.ilangBeses ?? "",
          ];
        }),
    ];
    const csv = rows
      .map((row) =>
        row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")
      )
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `levels_${year}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const exportLevelsToWord = async () => {
    const lists = levelGroups
      .map(({ level, members }) => ({
        title: `Level ${level}`,
        names: members
          .map((member) => member.pangalan.trim())
          .filter(Boolean)
          .sort((first, second) => first.localeCompare(second, "fil")),
      }))
      .filter((level) => level.names.length > 0);

    if (lists.length === 0) {
      setError("There are no assigned names to export.");
      return;
    }

    setExportingWord(true);
    setError(null);
    setSuccess(null);
    try {
      await exportFamilyListsToWord(
        lists,
        `levels_${year}_${new Date().toISOString().slice(0, 10)}.docx`
      );
    } catch (exportError) {
      console.error("Error exporting levels to Word:", exportError);
      setError("Could not export the level list to Word.");
    } finally {
      setExportingWord(false);
    }
  };

  const saveLevels = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      await setDoc(doc(db, "registrationLevelConfigs", year), {
        upperBounds,
        updatedAt: new Date().toISOString(),
      });

      const assignments = attendees.map((attendee) => {
        const attendanceLevel = getLevelForAttendance(
          attendee.ilangBeses,
          upperBounds
        );
        return { ...attendee, attendanceLevel };
      });

      for (let start = 0; start < assignments.length; start += 450) {
        const batch = writeBatch(db);
        for (const attendee of assignments.slice(start, start + 450)) {
          batch.update(doc(db, collectionName, attendee.id), {
            attendanceLevel:
              attendee.attendanceLevel === undefined
                ? deleteField()
                : attendee.attendanceLevel,
          });
        }
        await batch.commit();
      }

      setAttendees(assignments);
      setSuccess(
        attendees.length === 0
          ? `Level ranges saved for ${year}. There are no attendees to assign yet.`
          : attendeesWithInvalidCounts.length > 0
            ? `Level ranges saved. Assigned ${attendees.length - attendeesWithInvalidCounts.length} attendee(s); ${attendeesWithInvalidCounts.length} need a valid attendance count.`
            : `Level ranges saved and ${attendees.length} attendee(s) assigned for ${year}.`
      );
    } catch (saveError) {
      console.error("Error saving attendance levels:", saveError);
      await loadData();
      setError("Could not save level ranges or assignments. Check Firestore access; some assignments may have been saved.");
    } finally {
      setSaving(false);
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
          <CardTitle>Create Levels - {year}</CardTitle>
          <CardDescription>
            Set continuous attendance ranges for each level. The final level includes 9+ attendances.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upperBounds.map((upperBound, index) => {
              const start = index === 0 ? 1 : upperBounds[index - 1] + 1;
              const isLastLevel = index === upperBounds.length - 1;
              const nextUpperBound = upperBounds[index + 1];
              const possibleUpperBounds = isLastLevel
                ? []
                : Array.from(
                    { length: nextUpperBound - start },
                    (_, offset) => start + offset
                  );

              return (
                <Card key={`level-${index + 1}`}>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Layers className="h-5 w-5 text-primary" />
                      Level {index + 1}
                    </CardTitle>
                    <CardDescription>
                      Attendance range: {start}-{isLastLevel ? "9+" : upperBound}
                    </CardDescription>
                  </CardHeader>
                  {!isLastLevel && (
                    <CardContent className="space-y-2">
                      <label
                        htmlFor={`level-upper-bound-${index}`}
                        className="text-sm font-medium"
                      >
                        Ends at
                      </label>
                      <Select
                        value={String(upperBound)}
                        onValueChange={(value) => updateUpperBound(index, value)}
                      >
                        <SelectTrigger id={`level-upper-bound-${index}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {possibleUpperBounds.map((bound) => (
                            <SelectItem key={bound} value={String(bound)}>
                              {bound}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </CardContent>
                  )}
                  {isLastLevel && (
                    <CardContent className="text-sm text-muted-foreground">
                      Includes {start} through 9+
                    </CardContent>
                  )}
                </Card>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={addLevel}
              disabled={saving || upperBounds.length >= MAX_LEVEL_COUNT || lastLevelStart >= MAX_ATTENDANCE_COUNT}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Level
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={removeLevel}
              disabled={saving || upperBounds.length <= 1}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Remove Last Level
            </Button>
            <Button onClick={saveLevels} disabled={loadingData || saving}>
              <Save className="mr-2 h-4 w-4" />
              {saving ? "Saving..." : "Save Levels and Assign Attendees"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={exportLevels}
              disabled={loadingData || saving || attendees.length === 0}
            >
              <Download className="mr-2 h-4 w-4" />
              Export as CSV
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={exportLevelsToWord}
              disabled={loadingData || saving || exportingWord || attendees.length === 0}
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
          {success && (
            <p role="status" className="text-sm text-primary">
              {success}
            </p>
          )}

          {loadingData ? (
            <p className="py-6 text-center text-muted-foreground">
              Loading attendees and saved levels...
            </p>
          ) : attendees.length === 0 ? (
            <p className="py-6 text-center text-muted-foreground">
              No attendees are registered for {year} yet.
            </p>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                Level groups preview the current ranges. Save the levels to persist these assignments.
              </p>
              {attendeesWithInvalidCounts.length > 0 && (
                <div className="space-y-2 rounded-md border border-destructive/50 p-4">
                  <h2 className="font-semibold text-destructive">
                    {attendeesWithInvalidCounts.length} attendee(s) need a valid attendance count
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    They will remain unassigned until their attendance count is updated to a value from 1 to 8 or 9+.
                  </p>
                  <ul className="list-inside list-disc text-sm">
                    {attendeesWithInvalidCounts.map((attendee) => (
                      <li key={attendee.id}>
                        {attendee.pangalan || "Unnamed attendee"}: {attendee.ilangBeses || "not set"}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {levelGroups.map(({ level, members }) => (
                  <Card key={level}>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg">Level {level}</CardTitle>
                      <CardDescription>
                        {members.length} attendee{members.length === 1 ? "" : "s"}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {members.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No assigned attendees.</p>
                      ) : (
                        <ul className="space-y-2 text-sm">
                          {members.map((attendee) => (
                            <li key={attendee.id}>
                              {attendee.pangalan || "Unnamed attendee"} ({attendee.ilangBeses})
                            </li>
                          ))}
                        </ul>
                      )}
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
                        {unassignedAttendees.map((attendee) => (
                          <li key={attendee.id}>{attendee.pangalan || "Unnamed attendee"}</li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
