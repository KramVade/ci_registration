"use client";

import { useAuth } from "@/lib/auth-context";
import {
  collection,
  doc,
  getDocs,
  writeBatch,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  getRegistrationCollectionName,
  type RegistrationYear,
} from "@/lib/registration-collections";

type ContributionRegistration = {
  id: string;
  pangalan: string;
  localChurch?: string;
  ambagRice?: string;
  ambagInKinds?: string;
  paymentStatus?: string;
  plato?: string;
  kutsara?: string;
  baso?: string;
  beddings?: string;
};

type ItemField = "plato" | "kutsara" | "baso" | "beddings";
type ItemAssignments = Record<ItemField, boolean>;
type ContributionPatch = Partial<
  Pick<
    ContributionRegistration,
    | "ambagRice"
    | "ambagInKinds"
    | "paymentStatus"
    | ItemField
  >
>;

const ITEM_FIELDS: { key: ItemField; label: string }[] = [
  { key: "plato", label: "Plato" },
  { key: "kutsara", label: "Kutsara" },
  { key: "baso", label: "Baso" },
  { key: "beddings", label: "Beddings" },
];

type ChurchGroupProps = {
  church: string;
  registrations: ContributionRegistration[];
  onApply: (ids: string[], patch: ContributionPatch) => Promise<boolean>;
};

function ChurchContributionGroup({
  church,
  registrations,
  onApply,
}: ChurchGroupProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [applyPaymentStatus, setApplyPaymentStatus] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<"paid" | "unpaid">("unpaid");
  const [rice, setRice] = useState("");
  const [inKinds, setInKinds] = useState("");
  const [applyItems, setApplyItems] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [items, setItems] = useState<ItemAssignments>({
    plato: false,
    kutsara: false,
    baso: false,
    beddings: false,
  });
  const [isSaving, setIsSaving] = useState(false);

  const selected = new Set(selectedIds);
  const visibleRegistrations = registrations.filter((registration) =>
    registration.pangalan.toLowerCase().includes(searchTerm.trim().toLowerCase())
  );
  const visibleIds = visibleRegistrations.map(({ id }) => id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));
  const hasChanges =
    applyPaymentStatus ||
    rice.trim() !== "" ||
    inKinds.trim() !== "" ||
    applyItems;

  const toggleRegistration = (id: string, checked: boolean) => {
    setSelectedIds((current) =>
      checked ? [...current, id] : current.filter((selectedId) => selectedId !== id)
    );
  };

  const handleApply = async () => {
    const patch: ContributionPatch = {};
    if (applyPaymentStatus) patch.paymentStatus = paymentStatus;
    if (rice.trim() !== "") patch.ambagRice = rice.trim();
    if (inKinds.trim() !== "") patch.ambagInKinds = inKinds.trim();
    if (applyItems) {
      ITEM_FIELDS.forEach(({ key }) => {
        patch[key] = String(items[key]);
      });
    }

    if (Object.keys(patch).length === 0) return;

    setIsSaving(true);
    try {
      const succeeded = await onApply(selectedIds, patch);
      if (succeeded) {
        setSelectedIds([]);
        setApplyPaymentStatus(false);
        setPaymentStatus("unpaid");
        setRice("");
        setInKinds("");
        setApplyItems(false);
        setItems({
          plato: false,
          kutsara: false,
          baso: false,
          beddings: false,
        });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const toggleVisibleRegistrations = (checked: boolean) => {
    setSelectedIds((current) => {
      if (checked) {
        return Array.from(new Set([...current, ...visibleIds]));
      }
      const visibleIdSet = new Set(visibleIds);
      return current.filter((id) => !visibleIdSet.has(id));
    });
  };

  const togglePaymentStatus = async (registration: ContributionRegistration) => {
    setIsSaving(true);
    try {
      await onApply(
        [registration.id],
        { paymentStatus: registration.paymentStatus === "paid" ? "unpaid" : "paid" }
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>{church}</CardTitle>
            <CardDescription>
              {registrations.length} registration
              {registrations.length === 1 ? "" : "s"} · {selectedIds.length} selected
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Input
              className="w-full sm:w-56"
              placeholder={`Search names in ${church}`}
              aria-label={`Search names in ${church}`}
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={allVisibleSelected}
                onChange={(event) => toggleVisibleRegistrations(event.target.checked)}
              />
              Select visible
            </label>
            {selectedIds.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedIds([])}
              >
                Clear
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="p-2">Select</th>
                <th className="p-2">Name</th>
                <th className="p-2">Payment</th>
                <th className="p-2">Rice</th>
                <th className="p-2">In-Kinds</th>
                <th className="p-2">Items</th>
              </tr>
            </thead>
            <tbody>
              {visibleRegistrations.map((registration) => (
                <tr key={registration.id} className="border-b">
                  <td className="p-2">
                    <input
                      type="checkbox"
                      checked={selected.has(registration.id)}
                      aria-label={`Select ${registration.pangalan}`}
                      onChange={(event) =>
                        toggleRegistration(registration.id, event.target.checked)
                      }
                    />
                  </td>
                  <td className="p-2">{registration.pangalan}</td>
                  <td className="p-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={registration.paymentStatus === "paid" ? "default" : "outline"}
                      aria-pressed={registration.paymentStatus === "paid"}
                      disabled={isSaving}
                      onClick={() => togglePaymentStatus(registration)}
                    >
                      {registration.paymentStatus === "paid" ? "Paid" : "Unpaid"}
                    </Button>
                  </td>
                  <td className="p-2">
                    {registration.ambagRice ? `${registration.ambagRice} kg` : "—"}
                  </td>
                  <td className="p-2">{registration.ambagInKinds || "—"}</td>
                  <td className="p-2">
                    {ITEM_FIELDS.filter(({ key }) => registration[key] === "true")
                      .map(({ label }) => label)
                      .join(", ") || "—"}
                  </td>
                </tr>
              ))}
              {visibleRegistrations.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-muted-foreground">
                    No names match this search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="space-y-4 rounded-lg border p-4">
          <div>
            <h3 className="font-semibold">Update selected registrations</h3>
            <p className="text-sm text-muted-foreground">
              Blank inputs leave existing values unchanged. Item checkboxes apply
              only when “Update items” is selected.
              Select up to 500 registrations for each update.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="grid gap-2">
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={applyPaymentStatus}
                  onChange={(event) => setApplyPaymentStatus(event.target.checked)}
                />
                Update payment status
              </label>
              <Button
                type="button"
                variant={paymentStatus === "paid" ? "default" : "outline"}
                disabled={!applyPaymentStatus}
                aria-pressed={paymentStatus === "paid"}
                onClick={() =>
                  setPaymentStatus((current) => current === "paid" ? "unpaid" : "paid")
                }
              >
                {paymentStatus === "paid" ? "Paid" : "Unpaid"}
              </Button>
            </div>
            <div className="grid gap-2">
              <label htmlFor={`rice-${church}`} className="text-sm font-medium">
                Rice (kg)
              </label>
              <Input
                id={`rice-${church}`}
                type="number"
                min="0"
                placeholder="No change"
                value={rice}
                onChange={(event) => setRice(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor={`in-kinds-${church}`} className="text-sm font-medium">
                In-Kinds
              </label>
              <Input
                id={`in-kinds-${church}`}
                placeholder="No change"
                value={inKinds}
                onChange={(event) => setInKinds(event.target.value)}
              />
            </div>
          </div>

          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={applyItems}
                onChange={(event) => setApplyItems(event.target.checked)}
              />
              Update items for selected participants
            </label>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {ITEM_FIELDS.map(({ key, label }) => (
                <label key={key} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={items[key]}
                    disabled={!applyItems}
                    onChange={(event) =>
                      setItems((current) => ({ ...current, [key]: event.target.checked }))
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
          <Button
            type="button"
            disabled={
              isSaving ||
              selectedIds.length === 0 ||
              !hasChanges
            }
            onClick={handleApply}
          >
            {isSaving
              ? "Saving..."
              : `Apply to ${selectedIds.length} selected`}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function ManageContributionsPage({ year }: { year: RegistrationYear }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [registrations, setRegistrations] = useState<ContributionRegistration[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const registrationCollectionName = getRegistrationCollectionName(year);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;

    const fetchRegistrations = async () => {
      setLoadingData(true);
      try {
        const snapshot = await getDocs(collection(db, registrationCollectionName));
        setRegistrations(
          snapshot.docs.map((registrationDoc) => ({
            id: registrationDoc.id,
            ...registrationDoc.data(),
          })) as ContributionRegistration[]
        );
      } catch (error) {
        console.error("Error fetching contributions:", error);
        toast({
          title: "Error",
          description: "Failed to load registrations.",
          variant: "destructive",
        });
      } finally {
        setLoadingData(false);
      }
    };

    fetchRegistrations();
  }, [user, registrationCollectionName, toast]);

  const groupedRegistrations = useMemo(() => {
    const groups = new Map<string, ContributionRegistration[]>();
    registrations.forEach((registration) => {
      const church = registration.localChurch || "Unspecified Church";
      const group = groups.get(church) || [];
      group.push(registration);
      groups.set(church, group);
    });
    return Array.from(groups.entries())
      .sort(([churchA], [churchB]) => churchA.localeCompare(churchB))
      .map(([church, members]) => [
        church,
        members.sort((a, b) => a.pangalan.localeCompare(b.pangalan)),
      ] as const);
  }, [registrations]);

  const applyContributionUpdates = async (
    ids: string[],
    patch: ContributionPatch
  ) => {
    if (ids.length > 500) {
      toast({
        title: "Too many selected",
        description: "Apply updates to no more than 500 registrations at a time.",
        variant: "destructive",
      });
      return false;
    }

    try {
      const batch = writeBatch(db);
      ids.forEach((id) => {
        batch.update(doc(db, registrationCollectionName, id), patch);
      });
      await batch.commit();
      const updatedIds = new Set(ids);
      setRegistrations((current) =>
        current.map((registration) =>
          updatedIds.has(registration.id)
            ? { ...registration, ...patch }
            : registration
        )
      );
      toast({
        title: "Success",
        description: `Updated ${ids.length} registration${ids.length === 1 ? "" : "s"}.`,
      });
      return true;
    } catch (error) {
      console.error("Error updating contributions:", error);
      toast({
        title: "Error",
        description: "Failed to update the selected registrations.",
        variant: "destructive",
      });
      return false;
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <main className="container mx-auto space-y-6 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Manage Contributions</h1>
          <p className="text-muted-foreground">
            Update payment, contributions, and items by church for {year}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select
            value={year}
            onValueChange={(selectedYear) =>
              router.push(`/dashboard/contributions?year=${selectedYear}`)
            }
          >
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2025">2025 (Archive)</SelectItem>
              <SelectItem value="2026">2026</SelectItem>
            </SelectContent>
          </Select>
          <Button asChild variant="outline">
            <Link href={`/dashboard?year=${year}`}>Back to Dashboard</Link>
          </Button>
        </div>
      </div>

      {loadingData ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Loading registrations...
          </CardContent>
        </Card>
      ) : groupedRegistrations.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No registrations found for {year}.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          {groupedRegistrations.map(([church, members]) => (
            <ChurchContributionGroup
              key={`${year}-${church}`}
              church={church}
              registrations={members}
              onApply={applyContributionUpdates}
            />
          ))}
        </div>
      )}
    </main>
  );
}
