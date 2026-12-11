import { useState } from "react";
import { Building2 } from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError } from "@/lib/api/client";
import { createCity, deleteCity, listCities, updateCity } from "@/lib/api/cities";

import type { City } from "./_types/entities";
import DashboardPageHeader from "./_components/DashboardPageHeader";
import CrudRowActions from "./_components/CrudRowActions";
import DeleteConfirmDialog from "./_components/DeleteConfirmDialog";
import EntityFormDialog from "./_components/EntityFormDialog";
import CoordinateFields from "./_components/CoordinateFields";
import { coordinateError, toCoord } from "./_components/coordinates";
import { useCrudResource } from "./_hooks/useCrudResource";

type CityFormState = {
  name: string;
  descp: string;
  lat: string;
  long: string;
  imageUrl: string;
};

const initialForm: CityFormState = {
  name: "",
  descp: "",
  lat: "",
  long: "",
  imageUrl: "",
};

const toPayload = (f: CityFormState) => ({
  name: f.name.trim(),
  descp: f.descp.trim(),
  lat: toCoord(f.lat),
  long: toCoord(f.long),
  imageUrl: f.imageUrl.trim() || null,
});

const CityPage = () => {
  const { rows, isLoading, error, createRow, updateRow, deleteRow } = useCrudResource({
    list: listCities,
    create: createCity,
    update: updateCity,
    remove: deleteCity,
  });

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [activeRow, setActiveRow] = useState<City | null>(null);
  const [formState, setFormState] = useState<CityFormState>(initialForm);
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setFormState(initialForm);
    setFormError("");
  };

  const validateForm = () => {
    if (!formState.name.trim() || !formState.descp.trim()) {
      setFormError("Both fields are required.");
      return false;
    }

    const coordError = coordinateError(formState.lat, formState.long);
    if (coordError) {
      setFormError(coordError);
      return false;
    }

    setFormError("");
    return true;
  };

  const handleCreate = async () => {
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await createRow(toPayload(formState));
      toast.success("City created.");
      setIsCreateOpen(false);
      resetForm();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to create city.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEdit = (row: City) => {
    setActiveRow(row);
    setFormState({
      name: row.name,
      descp: row.descp,
      lat: row.lat === null ? "" : String(row.lat),
      long: row.long === null ? "" : String(row.long),
      imageUrl: row.imageUrl ?? "",
    });
    setFormError("");
    setIsEditOpen(true);
  };

  const handleEdit = async () => {
    if (!activeRow || !validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await updateRow(activeRow.id, toPayload(formState));
      toast.success("City updated.");
      setIsEditOpen(false);
      setActiveRow(null);
      resetForm();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to update city.");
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
      toast.success("City deleted.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete city.");
    } finally {
      setIsDeleteOpen(false);
      setActiveRow(null);
    }
  };

  return (
    <div className="space-y-5 font-raleway">
      <DashboardPageHeader
        title="City"
        description="Manage core city nodes used across hotels, attractions, and route planning."
        createLabel="Create City"
        onCreate={() => {
          resetForm();
          setIsCreateOpen(true);
        }}
        icon={Building2}
        count={rows.length}
        iconColorClass="bg-gradient-to-br from-cyan-500 to-blue-600"
      />

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700">
          {error}
        </p>
      )}

      <Card className="overflow-hidden border-sky-200/70 bg-white/90 shadow-sm">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-sky-50/80">
              <TableRow>
                <TableHead className="w-[220px]">Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Coordinates</TableHead>
                <TableHead className="pr-4 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    Loading cities...
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    No city records found.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium">{row.name}</TableCell>
                    <TableCell className="max-w-[560px] text-muted-foreground">
                      {row.descp}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {row.lat !== null && row.long !== null
                        ? `${row.lat.toFixed(4)}, ${row.long.toFixed(4)}`
                        : "Not set"}
                    </TableCell>
                    <TableCell className="pr-4">
                      <CrudRowActions
                        onEdit={() => handleOpenEdit(row)}
                        onDelete={() => {
                          setActiveRow(row);
                          setIsDeleteOpen(true);
                        }}
                        editLabel={`Edit ${row.name}`}
                        deleteLabel={`Delete ${row.name}`}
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
        title="Create City"
        description="Add a new city with a short description."
        submitLabel="Create"
        onSubmit={handleCreate}
        isSubmitDisabled={isSubmitting}
      >
        {formError && <p className="text-sm font-medium text-rose-600">{formError}</p>}

        <div className="grid gap-2">
          <Label htmlFor="city-create-name">Name</Label>
          <Input
            id="city-create-name"
            value={formState.name}
            onChange={(event) =>
              setFormState((current) => ({ ...current, name: event.target.value }))
            }
            placeholder="Enter city name"
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="city-create-descp">Description</Label>
          <Textarea
            id="city-create-descp"
            className="min-h-[120px]"
            value={formState.descp}
            onChange={(event) =>
              setFormState((current) => ({ ...current, descp: event.target.value }))
            }
            placeholder="Enter city description"
          />
        </div>

        <CoordinateFields
          idPrefix="city-create"
          lat={formState.lat}
          long={formState.long}
          name={formState.name}
          onChange={(next) => setFormState((current) => ({ ...current, ...next }))}
        />

        <div className="grid gap-2">
          <Label htmlFor="city-create-image">Cover image URL (optional)</Label>
          <Input
            id="city-create-image"
            value={formState.imageUrl}
            onChange={(event) =>
              setFormState((current) => ({ ...current, imageUrl: event.target.value }))
            }
            placeholder="https://..."
          />
        </div>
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
        title="Edit City"
        description="Update city details."
        submitLabel="Save Changes"
        onSubmit={handleEdit}
        isSubmitDisabled={isSubmitting}
      >
        {formError && <p className="text-sm font-medium text-rose-600">{formError}</p>}

        <div className="grid gap-2">
          <Label htmlFor="city-edit-name">Name</Label>
          <Input
            id="city-edit-name"
            value={formState.name}
            onChange={(event) =>
              setFormState((current) => ({ ...current, name: event.target.value }))
            }
            placeholder="Enter city name"
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="city-edit-descp">Description</Label>
          <Textarea
            id="city-edit-descp"
            className="min-h-[120px]"
            value={formState.descp}
            onChange={(event) =>
              setFormState((current) => ({ ...current, descp: event.target.value }))
            }
            placeholder="Enter city description"
          />
        </div>

        <CoordinateFields
          idPrefix="city-edit"
          lat={formState.lat}
          long={formState.long}
          name={formState.name}
          onChange={(next) => setFormState((current) => ({ ...current, ...next }))}
        />

        <div className="grid gap-2">
          <Label htmlFor="city-edit-image">Cover image URL (optional)</Label>
          <Input
            id="city-edit-image"
            value={formState.imageUrl}
            onChange={(event) =>
              setFormState((current) => ({ ...current, imageUrl: event.target.value }))
            }
            placeholder="https://..."
          />
        </div>
      </EntityFormDialog>

      <DeleteConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title="Delete city"
        description={`This will permanently delete ${activeRow?.name ?? "this city"}.`}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default CityPage;
