import { useEffect, useMemo, useState } from "react";
import { Route } from "lucide-react";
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
import { listCities } from "@/lib/api/cities";
import {
  createTravelConnector,
  deleteTravelConnector,
  listTravelConnectors,
  updateTravelConnector,
} from "@/lib/api/travelConnectors";

import { travelModes } from "./_data/mockData";
import type { City, TravelConnector, TravelMode } from "./_types/entities";
import DashboardPageHeader from "./_components/DashboardPageHeader";
import CrudRowActions from "./_components/CrudRowActions";
import DeleteConfirmDialog from "./_components/DeleteConfirmDialog";
import EntityFormDialog from "./_components/EntityFormDialog";
import SearchableSelect from "./_components/SearchableSelect";
import { useCrudResource } from "./_hooks/useCrudResource";

type TravelConnectorFormState = {
  city1Id: string;
  city2Id: string;
  mode: TravelMode;
  timeInMinutes: string;
};

const initialForm: TravelConnectorFormState = {
  city1Id: "",
  city2Id: "",
  mode: travelModes[0],
  timeInMinutes: "",
};

const modeBadgeMap: Record<TravelMode, "default" | "secondary" | "outline" | "success" | "warning"> = {
  Car: "secondary",
  Bus: "default",
  Bike: "success",
  Walk: "warning",
  Boat: "outline",
};

const TravelConnectorPage = () => {
  const { rows, isLoading, error, createRow, updateRow, deleteRow } = useCrudResource({
    list: listTravelConnectors,
    create: createTravelConnector,
    update: updateTravelConnector,
    remove: deleteTravelConnector,
  });

  const [cities, setCities] = useState<City[]>([]);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [activeRow, setActiveRow] = useState<TravelConnector | null>(null);
  const [formState, setFormState] = useState<TravelConnectorFormState>(initialForm);
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    listCities()
      .then((data) => {
        if (!cancelled) setCities(data);
      })
      .catch(() => {
        if (!cancelled) toast.error("Failed to load cities.");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const cityOptions = useMemo(
    () => cities.map((city) => ({ value: city.id, label: city.name })),
    [cities]
  );

  const resetForm = () => {
    setFormState(initialForm);
    setFormError("");
  };

  const validate = () => {
    if (!formState.city1Id || !formState.city2Id || !formState.mode || !formState.timeInMinutes) {
      setFormError("All fields are required.");
      return false;
    }

    if (formState.city1Id === formState.city2Id) {
      setFormError("City 1 and City 2 must be different.");
      return false;
    }

    const minutes = Number(formState.timeInMinutes);
    if (!Number.isFinite(minutes) || minutes <= 0) {
      setFormError("Time in minutes must be greater than 0.");
      return false;
    }

    setFormError("");
    return true;
  };

  const buildPayload = () => ({
    city1Id: formState.city1Id,
    city2Id: formState.city2Id,
    mode: formState.mode,
    timeInMinutes: Number(formState.timeInMinutes),
  });

  const handleCreate = async () => {
    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await createRow(buildPayload());
      toast.success("Travel connector created.");
      setIsCreateOpen(false);
      resetForm();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to create connector.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEdit = (row: TravelConnector) => {
    setActiveRow(row);
    setFormState({
      city1Id: row.city1Id,
      city2Id: row.city2Id,
      mode: row.mode,
      timeInMinutes: String(row.timeInMinutes),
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
      toast.success("Travel connector updated.");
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
      toast.success("Travel connector deleted.");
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
          <Label>City 1</Label>
          <SearchableSelect
            value={formState.city1Id}
            onValueChange={(value) =>
              setFormState((current) => ({ ...current, city1Id: value }))
            }
            options={cityOptions}
            placeholder="Select city 1"
            searchPlaceholder="Search city"
            emptyText="No city found"
          />
        </div>

        <div className="grid gap-2">
          <Label>City 2</Label>
          <SearchableSelect
            value={formState.city2Id}
            onValueChange={(value) =>
              setFormState((current) => ({ ...current, city2Id: value }))
            }
            options={cityOptions}
            placeholder="Select city 2"
            searchPlaceholder="Search city"
            emptyText="No city found"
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
          <Label htmlFor={`${idPrefix}-time`}>Time in minutes</Label>
          <Input
            id={`${idPrefix}-time`}
            type="number"
            min={1}
            value={formState.timeInMinutes}
            onChange={(event) =>
              setFormState((current) => ({ ...current, timeInMinutes: event.target.value }))
            }
            placeholder="e.g. 60"
          />
        </div>
      </div>
    </>
  );

  return (
    <div className="space-y-5 font-raleway">
      <DashboardPageHeader
        title="Travel Connector"
        description="Define estimated connection time and transport mode between two cities."
        createLabel="Create Connector"
        onCreate={() => {
          resetForm();
          setIsCreateOpen(true);
        }}
        icon={Route}
        count={rows.length}
        iconColorClass="bg-gradient-to-br from-indigo-500 to-violet-600"
      />

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700">
          {error}
        </p>
      )}

      <Card className="overflow-hidden border-indigo-200/70 bg-white/90 shadow-sm">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-indigo-50/80">
              <TableRow>
                <TableHead>City 1</TableHead>
                <TableHead>City 2</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead>Time (min)</TableHead>
                <TableHead className="pr-4 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    Loading travel connectors...
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    No travel connectors available.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium">{row.city1}</TableCell>
                    <TableCell className="font-medium">{row.city2}</TableCell>
                    <TableCell>
                      <Badge variant={modeBadgeMap[row.mode]}>{row.mode}</Badge>
                    </TableCell>
                    <TableCell>{row.timeInMinutes}</TableCell>
                    <TableCell className="pr-4">
                      <CrudRowActions
                        onEdit={() => handleOpenEdit(row)}
                        onDelete={() => {
                          setActiveRow(row);
                          setIsDeleteOpen(true);
                        }}
                        editLabel={`Edit connector ${row.city1} to ${row.city2}`}
                        deleteLabel={`Delete connector ${row.city1} to ${row.city2}`}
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
        title="Create Travel Connector"
        description="Add a city-to-city travel connection."
        submitLabel="Create"
        onSubmit={handleCreate}
        isSubmitDisabled={isSubmitting}
      >
        {renderForm("travel-connector-create")}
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
        title="Edit Travel Connector"
        description="Update city connection details."
        submitLabel="Save Changes"
        onSubmit={handleEdit}
        isSubmitDisabled={isSubmitting}
      >
        {renderForm("travel-connector-edit")}
      </EntityFormDialog>

      <DeleteConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title="Delete travel connector"
        description={`This will remove connector ${activeRow?.city1 ?? ""} to ${activeRow?.city2 ?? ""}.`}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default TravelConnectorPage;
