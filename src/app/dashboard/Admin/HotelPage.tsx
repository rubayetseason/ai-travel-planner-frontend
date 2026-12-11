import { useEffect, useMemo, useState } from "react";
import { Hotel } from "lucide-react";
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
import { createHotel, deleteHotel, listHotels, updateHotel } from "@/lib/api/hotels";

import { hotelCategories } from "./_data/mockData";
import type { City, HotelCategory, HotelItem, Tag } from "./_types/entities";
import DashboardPageHeader from "./_components/DashboardPageHeader";
import CrudRowActions from "./_components/CrudRowActions";
import DeleteConfirmDialog from "./_components/DeleteConfirmDialog";
import EntityFormDialog from "./_components/EntityFormDialog";
import SearchableSelect from "./_components/SearchableSelect";
import TagPicker from "./_components/TagPicker";
import CoordinateFields from "./_components/CoordinateFields";
import { coordinateError, toCoord } from "./_components/coordinates";
import { Textarea } from "@/components/ui/textarea";
import { useCrudResource } from "./_hooks/useCrudResource";

type HotelFormState = {
  cityId: string;
  name: string;
  category: HotelCategory;
  price: string;
  description: string;
  lat: string;
  long: string;
  imageUrl: string;
  suggestedFor: Tag[];
  notSuggestedFor: Tag[];
};

const initialForm: HotelFormState = {
  cityId: "",
  name: "",
  category: hotelCategories[0],
  price: "",
  description: "",
  lat: "",
  long: "",
  imageUrl: "",
  suggestedFor: [],
  notSuggestedFor: [],
};

const HotelPage = () => {
  const { rows, isLoading, error, createRow, updateRow, deleteRow } = useCrudResource({
    list: listHotels,
    create: createHotel,
    update: updateHotel,
    remove: deleteHotel,
  });

  const [cities, setCities] = useState<City[]>([]);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [activeRow, setActiveRow] = useState<HotelItem | null>(null);
  const [formState, setFormState] = useState<HotelFormState>(initialForm);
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
    if (!formState.cityId || !formState.name.trim() || !formState.category || !formState.price) {
      setFormError("All fields are required.");
      return false;
    }

    const numericPrice = Number(formState.price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setFormError("Price must be greater than 0.");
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

  const buildPayload = () => ({
    cityId: formState.cityId,
    name: formState.name.trim(),
    category: formState.category,
    price: Number(formState.price),
    description: formState.description.trim() || null,
    lat: toCoord(formState.lat),
    long: toCoord(formState.long),
    imageUrl: formState.imageUrl.trim() || null,
    suggestedFor: formState.suggestedFor,
    notSuggestedFor: formState.notSuggestedFor,
  });

  const handleCreate = async () => {
    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await createRow(buildPayload());
      toast.success("Hotel created.");
      setIsCreateOpen(false);
      resetForm();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to create hotel.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEdit = (row: HotelItem) => {
    setActiveRow(row);
    setFormState({
      cityId: row.cityId,
      name: row.name,
      category: row.category,
      price: String(row.price),
      description: row.description ?? "",
      lat: row.lat === null ? "" : String(row.lat),
      long: row.long === null ? "" : String(row.long),
      imageUrl: row.imageUrl ?? "",
      suggestedFor: row.suggestedFor,
      notSuggestedFor: row.notSuggestedFor,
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
      toast.success("Hotel updated.");
      setIsEditOpen(false);
      setActiveRow(null);
      resetForm();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to update hotel.");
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
      toast.success("Hotel deleted.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete hotel.");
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
          <Label>City</Label>
          <SearchableSelect
            value={formState.cityId}
            onValueChange={(value) =>
              setFormState((current) => ({ ...current, cityId: value }))
            }
            options={cityOptions}
            placeholder="Select city"
            searchPlaceholder="Search city"
            emptyText="No city found"
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor={`${idPrefix}-name`}>Name</Label>
          <Input
            id={`${idPrefix}-name`}
            value={formState.name}
            onChange={(event) =>
              setFormState((current) => ({ ...current, name: event.target.value }))
            }
            placeholder="Hotel name"
          />
        </div>

        <div className="grid gap-2">
          <Label>Category</Label>
          <Select
            value={formState.category}
            onValueChange={(value) =>
              setFormState((current) => ({
                ...current,
                category: value as HotelCategory,
              }))
            }
          >
            <SelectTrigger className="bg-white">
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {hotelCategories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor={`${idPrefix}-price`}>Price</Label>
          <Input
            id={`${idPrefix}-price`}
            type="number"
            min={1}
            value={formState.price}
            onChange={(event) =>
              setFormState((current) => ({ ...current, price: event.target.value }))
            }
            placeholder="Price per night (BDT)"
          />
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-description`}>Description (optional)</Label>
        <Textarea
          id={`${idPrefix}-description`}
          value={formState.description}
          onChange={(event) =>
            setFormState((current) => ({ ...current, description: event.target.value }))
          }
          placeholder="Short description shown on the itinerary"
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-image`}>Image URL (optional)</Label>
        <Input
          id={`${idPrefix}-image`}
          value={formState.imageUrl}
          onChange={(event) =>
            setFormState((current) => ({ ...current, imageUrl: event.target.value }))
          }
          placeholder="https://..."
        />
      </div>

      <CoordinateFields
        idPrefix={idPrefix}
        lat={formState.lat}
        long={formState.long}
        name={formState.name}
        onChange={(next) => setFormState((current) => ({ ...current, ...next }))}
      />

      <TagPicker
        label="Suggested for"
        value={formState.suggestedFor}
        exclude={formState.notSuggestedFor}
        onChange={(tags) => setFormState((current) => ({ ...current, suggestedFor: tags }))}
      />

      <TagPicker
        label="Not suggested for"
        value={formState.notSuggestedFor}
        exclude={formState.suggestedFor}
        onChange={(tags) => setFormState((current) => ({ ...current, notSuggestedFor: tags }))}
      />
    </>
  );

  return (
    <div className="space-y-5 font-raleway">
      <DashboardPageHeader
        title="Hotel"
        description="Maintain hotel inventories with city, category, and pricing details."
        createLabel="Create Hotel"
        onCreate={() => {
          resetForm();
          setIsCreateOpen(true);
        }}
        icon={Hotel}
        count={rows.length}
        iconColorClass="bg-gradient-to-br from-emerald-500 to-teal-600"
      />

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700">
          {error}
        </p>
      )}

      <Card className="overflow-hidden border-emerald-200/70 bg-white/90 shadow-sm">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-emerald-50/80">
              <TableRow>
                <TableHead>City</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Tags</TableHead>
                <TableHead className="pr-4 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    Loading hotels...
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    No hotels available.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium">{row.city}</TableCell>
                    <TableCell>{row.name}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{row.category}</Badge>
                    </TableCell>
                    <TableCell>৳{row.price}</TableCell>
                    <TableCell className="max-w-[220px]">
                      <div className="flex flex-wrap gap-1">
                        {row.suggestedFor.map((tag) => (
                          <Badge key={tag} variant="success" className="capitalize">
                            {tag}
                          </Badge>
                        ))}
                      </div>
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
        title="Create Hotel"
        description="Add a hotel record for a selected city."
        submitLabel="Create"
        onSubmit={handleCreate}
        isSubmitDisabled={isSubmitting}
      >
        {renderForm("hotel-create")}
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
        title="Edit Hotel"
        description="Update hotel details."
        submitLabel="Save Changes"
        onSubmit={handleEdit}
        isSubmitDisabled={isSubmitting}
      >
        {renderForm("hotel-edit")}
      </EntityFormDialog>

      <DeleteConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title="Delete hotel"
        description={`This will permanently delete ${activeRow?.name ?? "this hotel"}.`}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default HotelPage;
