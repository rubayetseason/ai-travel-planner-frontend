import { useEffect, useMemo, useState } from "react";
import { Link2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError } from "@/lib/api/client";
import {
  createAttractionConnector,
  deleteAttractionConnector,
  listAttractionConnectors,
  updateAttractionConnector,
} from "@/lib/api/attractionConnectors";
import { listAttractions } from "@/lib/api/attractions";
import { listHotels } from "@/lib/api/hotels";

import { travelModes } from "./_data/mockData";
import type { Attraction, AttractionConnector, HotelItem, TravelMode } from "./_types/entities";
import DashboardPageHeader from "./_components/DashboardPageHeader";
import CrudRowActions from "./_components/CrudRowActions";
import DeleteConfirmDialog from "./_components/DeleteConfirmDialog";
import EntityFormDialog from "./_components/EntityFormDialog";
import SearchableSelect from "./_components/SearchableSelect";
import { useCrudResource } from "./_hooks/useCrudResource";

type AttractionConnectorFormState = {
  hotelId: string;
  attractionId: string;
  mode: TravelMode;
  time: string;
};

const initialForm: AttractionConnectorFormState = {
  hotelId: "",
  attractionId: "",
  mode: travelModes[0],
  time: "",
};

const modeBadgeMap: Record<TravelMode, "default" | "secondary" | "outline" | "success" | "warning"> = {
  Car: "secondary",
  Bus: "default",
  Bike: "success",
  Walk: "warning",
  Boat: "outline",
};

const AttractionConnectorPage = () => {
  const { rows, isLoading, error, createRow, updateRow, deleteRow } = useCrudResource({
    list: listAttractionConnectors,
    create: createAttractionConnector,
    update: updateAttractionConnector,
    remove: deleteAttractionConnector,
  });

  const [hotels, setHotels] = useState<HotelItem[]>([]);
  const [attractions, setAttractions] = useState<Attraction[]>([]);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [activeRow, setActiveRow] = useState<AttractionConnector | null>(null);
  const [formState, setFormState] = useState<AttractionConnectorFormState>(initialForm);
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    Promise.all([listHotels(), listAttractions()])
      .then(([hotelData, attractionData]) => {
        if (!cancelled) {
          setHotels(hotelData);
          setAttractions(attractionData);
        }
      })
      .catch(() => {
        if (!cancelled) toast.error("Failed to load hotels/attractions.");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const hotelOptions = useMemo(
    () => hotels.map((hotel) => ({ value: hotel.id, label: hotel.name })),
    [hotels]
  );

  const attractionOptions = useMemo(
    () =>
      attractions.map((attraction) => ({
        value: attraction.id,
        label: attraction.name,
      })),
    [attractions]
  );

  const resetForm = () => {
    setFormState(initialForm);
    setFormError("");
  };

  const validate = () => {
    if (!formState.hotelId || !formState.attractionId || !formState.mode || !formState.time) {
      setFormError("All fields are required.");
      return false;
    }

    const numericTime = Number(formState.time);
    if (!Number.isFinite(numericTime) || numericTime <= 0) {
      setFormError("Time must be greater than 0.");
      return false;
    }

    setFormError("");
    return true;
  };

  const buildPayload = () => ({
    hotelId: formState.hotelId,
    attractionId: formState.attractionId,
    mode: formState.mode,
    time: Number(formState.time),
  });

  const handleCreate = async () => {
    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await createRow(buildPayload());
      toast.success("Attraction connector created.");
      setIsCreateOpen(false);
      resetForm();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to create connector.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEdit = (row: AttractionConnector) => {
    setActiveRow(row);
    setFormState({
      hotelId: row.hotelId,
      attractionId: row.attractionId,
      mode: row.mode,
      time: String(row.time),
    });
    setFormError("");
    setIsEditOpen(true);
  };

  const handleEdit = async () => {
    if (!activeRow || !validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await updateRow(activeRow.id, buildPayload());
      toast.success("Attraction connector updated.");
      setIsEditOpen(false);
      setActiveRow(null);
      resetForm();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to update connector.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!activeRow) {
      return;
    }

    try {
      await deleteRow(activeRow.id);
      toast.success("Attraction connector deleted.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete connector.");
    } finally {
      setIsDeleteOpen(false);
      setActiveRow(null);
    }
  };

  const renderForm = (idPrefix: string) => (
    <>
      {formError && <p className="text-sm font-medium text-rose-600">{formError}</p>}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="grid gap-2">
          <Label>Hotel</Label>
          <SearchableSelect
            value={formState.hotelId}
            onValueChange={(value) =>
              setFormState((current) => ({ ...current, hotelId: value }))
            }
            options={hotelOptions}
            placeholder="Select hotel"
            searchPlaceholder="Search hotel"
            emptyText="No hotel found"
          />
        </div>

        <div className="grid gap-2">
          <Label>Attraction</Label>
          <SearchableSelect
            value={formState.attractionId}
            onValueChange={(value) =>
              setFormState((current) => ({ ...current, attractionId: value }))
            }
            options={attractionOptions}
            placeholder="Select attraction"
            searchPlaceholder="Search attraction"
            emptyText="No attraction found"
          />
        </div>

        <div className="grid gap-2">
          <Label>Mode</Label>
          <Select
            value={formState.mode}
            onValueChange={(value) =>
              setFormState((current) => ({ ...current, mode: value as TravelMode }))
            }
          >
            <SelectTrigger className="bg-white">
              <SelectValue placeholder="Select mode" />
            </SelectTrigger>
            <SelectContent>
              {travelModes.map((mode) => (
                <SelectItem key={mode} value={mode}>
                  {mode}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor={`${idPrefix}-time`}>Time</Label>
          <Input
            id={`${idPrefix}-time`}
            type="number"
            min={1}
            value={formState.time}
            onChange={(event) =>
              setFormState((current) => ({ ...current, time: event.target.value }))
            }
            placeholder="Time in minutes"
          />
        </div>
      </div>
    </>
  );

  return (
    <div className="space-y-5 font-raleway">
      <DashboardPageHeader
        title="Attraction Connector"
        description="Connect hotels with nearby attractions including travel mode and ETA."
        createLabel="Create Connector"
        onCreate={() => {
          resetForm();
          setIsCreateOpen(true);
        }}
        icon={Link2}
        count={rows.length}
        iconColorClass="bg-gradient-to-br from-amber-500 to-orange-600"
      />

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700">
          {error}
        </p>
      )}

      <Card className="overflow-hidden border-amber-200/70 bg-white/90 shadow-sm">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-amber-50/80">
              <TableRow>
                <TableHead>Hotel</TableHead>
                <TableHead>Attraction</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead>Time</TableHead>
                <TableHead className="pr-4 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    Loading attraction connectors...
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    No attraction connectors available.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium">{row.hotel}</TableCell>
                    <TableCell>{row.attraction}</TableCell>
                    <TableCell>
                      <Badge variant={modeBadgeMap[row.mode]}>{row.mode}</Badge>
                    </TableCell>
                    <TableCell>{row.time} min</TableCell>
                    <TableCell className="pr-4">
                      <CrudRowActions
                        onEdit={() => handleOpenEdit(row)}
                        onDelete={() => {
                          setActiveRow(row);
                          setIsDeleteOpen(true);
                        }}
                        editLabel={`Edit connector ${row.hotel} to ${row.attraction}`}
                        deleteLabel={`Delete connector ${row.hotel} to ${row.attraction}`}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <EntityFormDialog
        open={isCreateOpen}
        onOpenChange={(open) => {
          setIsCreateOpen(open);
          if (!open) {
            resetForm();
          }
        }}
        title="Create Attraction Connector"
        description="Add a hotel-to-attraction connection route."
        submitLabel="Create"
        onSubmit={handleCreate}
        isSubmitDisabled={isSubmitting}
      >
        {renderForm("attraction-connector-create")}
      </EntityFormDialog>

      <EntityFormDialog
        open={isEditOpen}
        onOpenChange={(open) => {
          setIsEditOpen(open);
          if (!open) {
            setActiveRow(null);
            resetForm();
          }
        }}
        title="Edit Attraction Connector"
        description="Update connector details."
        submitLabel="Save Changes"
        onSubmit={handleEdit}
        isSubmitDisabled={isSubmitting}
      >
        {renderForm("attraction-connector-edit")}
      </EntityFormDialog>

      <DeleteConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title="Delete attraction connector"
        description={`This will remove connector ${activeRow?.hotel ?? ""} to ${activeRow?.attraction ?? ""}.`}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default AttractionConnectorPage;
