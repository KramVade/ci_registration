"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ATTENDANCE_COUNT_OPTIONS, CHURCH_OPTIONS } from "@/lib/registration-options";

type Registration = {
  id: string;
  pangalan: string;
  email?: string;
  palayaw: string;
  kaarawan: string;
  edad: string;
  kasarian: string;
  tirahan: string;
  contactNumber: string;
  inabot: string;
  tatay: string;
  nanay: string;
  localChurch: string;
  kasapian: string;
  posisyonIglesya?: string;
  posisyonOrganisasyon?: string;
  ilangBeses: string;
  mgaInaasahan: string;
};

type EditRegistrationDialogProps = {
  registration: Registration | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (id: string, data: Omit<Registration, "id">) => Promise<void>;
};

export function EditRegistrationDialog({
  registration,
  open,
  onOpenChange,
  onSave,
}: EditRegistrationDialogProps) {
  const [formData, setFormData] = useState<Omit<Registration, "id">>({
    pangalan: "",
    email: "",
    palayaw: "",
    kaarawan: "",
    edad: "",
    kasarian: "Lalaki",
    tirahan: "",
    contactNumber: "",
    inabot: "",
    tatay: "",
    nanay: "",
    localChurch: "",
    kasapian: "Baptized",
    posisyonIglesya: "",
    posisyonOrganisasyon: "",
    ilangBeses: "",
    mgaInaasahan: "",
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (registration) {
      setFormData({
        pangalan: registration.pangalan,
        email: registration.email || "",
        palayaw: registration.palayaw,
        kaarawan: registration.kaarawan,
        edad: registration.edad,
        kasarian: registration.kasarian,
        tirahan: registration.tirahan,
        contactNumber: registration.contactNumber,
        inabot: registration.inabot,
        tatay: registration.tatay,
        nanay: registration.nanay,
        localChurch: registration.localChurch,
        kasapian: registration.kasapian,
        posisyonIglesya: registration.posisyonIglesya,
        posisyonOrganisasyon: registration.posisyonOrganisasyon,
        ilangBeses: registration.ilangBeses,
        mgaInaasahan: registration.mgaInaasahan,
      });
    }
  }, [registration]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registration) return;

    setIsSaving(true);
    try {
      await onSave(registration.id, formData);
      onOpenChange(false);
    } catch (error) {
      console.error("Error saving:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Registration</DialogTitle>
          <DialogDescription>
            Update the registration details below.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-6 py-4">
            {/* Personal Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Personal Information</h3>
              
              <div className="grid gap-2">
                <Label htmlFor="pangalan">Pangalan (Full Name)</Label>
                <Input
                  id="pangalan"
                  value={formData.pangalan}
                  onChange={(e) => setFormData({ ...formData, pangalan: e.target.value })}
                  required
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="palayaw">Palayaw (Nickname)</Label>
                  <Input
                    id="palayaw"
                    value={formData.palayaw}
                    onChange={(e) => setFormData({ ...formData, palayaw: e.target.value })}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="kaarawan">Kaarawan (Birthday)</Label>
                  <Input
                    id="kaarawan"
                    type="date"
                    value={formData.kaarawan}
                    onChange={(e) => setFormData({ ...formData, kaarawan: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edad">Edad (Age)</Label>
                  <Input
                    id="edad"
                    type="number"
                    value={formData.edad}
                    onChange={(e) => setFormData({ ...formData, edad: e.target.value })}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Kasarian (Gender)</Label>
                  <RadioGroup
                    value={formData.kasarian}
                    onValueChange={(value) => setFormData({ ...formData, kasarian: value })}
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="Lalaki" id="lalaki" />
                      <Label htmlFor="lalaki">Lalaki</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="Babae" id="babae" />
                      <Label htmlFor="babae">Babae</Label>
                    </div>
                  </RadioGroup>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="tirahan">Tirahan (Address)</Label>
                <Input
                  id="tirahan"
                  value={formData.tirahan}
                  onChange={(e) => setFormData({ ...formData, tirahan: e.target.value })}
                  required
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="contactNumber">Contact Number</Label>
                <Input
                  id="contactNumber"
                  value={formData.contactNumber}
                  onChange={(e) => setFormData({ ...formData, contactNumber: e.target.value })}
                  required
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="inabot">Inabot na Pag-aaral (Educational Attainment)</Label>
                <Input
                  id="inabot"
                  value={formData.inabot}
                  onChange={(e) => setFormData({ ...formData, inabot: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="tatay">Pangalan ng Tatay</Label>
                  <Input
                    id="tatay"
                    value={formData.tatay}
                    onChange={(e) => setFormData({ ...formData, tatay: e.target.value })}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="nanay">Pangalan ng Nanay</Label>
                  <Input
                    id="nanay"
                    value={formData.nanay}
                    onChange={(e) => setFormData({ ...formData, nanay: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>

            {/* Church Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Church Information</h3>
              
              <div className="grid gap-2">
                <Label htmlFor="localChurch">Iglesya Lokal (Local Church)</Label>
                <Select
                  value={formData.localChurch}
                  onValueChange={(value) => setFormData({ ...formData, localChurch: value })}
                >
                  <SelectTrigger id="localChurch">
                    <SelectValue placeholder="Pumili ng lokal na simbahan" />
                  </SelectTrigger>
                  <SelectContent>
                    {formData.localChurch &&
                      !CHURCH_OPTIONS.some((church) => church === formData.localChurch) && (
                        <SelectItem value={formData.localChurch}>
                          {formData.localChurch} (existing value)
                        </SelectItem>
                      )}
                    {CHURCH_OPTIONS.map((church) => (
                      <SelectItem key={church} value={church}>
                        {church}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label>Kasapian (Membership)</Label>
                <RadioGroup
                  value={formData.kasapian}
                  onValueChange={(value) => setFormData({ ...formData, kasapian: value })}
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Baptized" id="baptized" />
                    <Label htmlFor="baptized">Baptized Member</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Professing" id="professing" />
                    <Label htmlFor="professing">Professing Member</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="posisyonIglesya">Posisyon sa Iglesya Lokal</Label>
                  <Input
                    id="posisyonIglesya"
                    value={formData.posisyonIglesya || ""}
                    onChange={(e) => setFormData({ ...formData, posisyonIglesya: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="posisyonOrganisasyon">Posisyon sa Organisasyon</Label>
                  <Input
                    id="posisyonOrganisasyon"
                    value={formData.posisyonOrganisasyon || ""}
                    onChange={(e) => setFormData({ ...formData, posisyonOrganisasyon: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {/* Event Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Event Information</h3>
              
              <div className="grid gap-2">
                <Label htmlFor="ilangBeses">Ilang beses nang dumadalo sa gawaing ito?</Label>
                <Select
                  value={formData.ilangBeses}
                  onValueChange={(value) => setFormData({ ...formData, ilangBeses: value })}
                >
                  <SelectTrigger id="ilangBeses">
                    <SelectValue placeholder="Pumili ng bilang" />
                  </SelectTrigger>
                  <SelectContent>
                    {formData.ilangBeses &&
                      !ATTENDANCE_COUNT_OPTIONS.some((count) => count === formData.ilangBeses) && (
                        <SelectItem value={formData.ilangBeses}>
                          {formData.ilangBeses} (existing value)
                        </SelectItem>
                      )}
                    {ATTENDANCE_COUNT_OPTIONS.map((count) => (
                      <SelectItem key={count} value={count}>
                        {count}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="mgaInaasahan">Inaasahan sa Gawaing Ito</Label>
                <Textarea
                  id="mgaInaasahan"
                  value={formData.mgaInaasahan}
                  onChange={(e) => setFormData({ ...formData, mgaInaasahan: e.target.value })}
                  required
                />
              </div>
            </div>

          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
