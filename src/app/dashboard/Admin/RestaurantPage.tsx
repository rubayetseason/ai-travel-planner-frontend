import { useEffect, useMemo, useState } from "react";
import { UtensilsCrossed } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api/client";
import { listCities } from "@/lib/api/cities";
import {
  createRestaurant,
  deleteRestaurant,
  listRestaurants,
  updateRestaurant,
} from "@/lib/api/restaurants";

import { hotelCategories } from "./_data/mockData";
import type { City, HotelCategory, Restaurant, Tag } from "./_types/entities";
import DashboardPageHeader from "./_components/DashboardPageHeader";
import CrudRowActions from "./_components/CrudRowActions";
import DeleteConfirmDialog from "./_components/DeleteConfirmDialog";
import EntityFormDialog from "./_components/EntityFormDialog";
import SearchableSelect from "./_components/SearchableSelect";
import TagPicker from "./_components/TagPicker";
import CoordinateFields from "./_components/CoordinateFields";
import { coordinateError, toCoord } from "./_components/coordinates";
import { useCrudResource } from "./_hooks/useCrudResource";

type RestaurantFormState = {
  cityId: string;
  name: string;
  description: string;
  priceTier: HotelCategory;
  rating: string;
  openingHours: string;
  imageUrl: string;
  lat: string;
  long: string;
  suggestedFor: Tag[];
  notSuggestedFor: Tag[];
};

const initialForm: RestaurantFormState = {
  cityId: "",
  name: "",
  description: "",
  priceTier: hotelCategories[0],
  rating: "",
  openingHours: "",
  imageUrl: "",
  lat: "",
  long: "",
  suggestedFor: [],
  notSuggestedFor: [],
};

const RestaurantPage = () => {
  const { rows, isLoading, error, createRow, updateRow, deleteRow } = useCrudResource({
    list: listRestaurants,
    create: createRestaurant,
    update: updateRestaurant,
    remove: deleteRestaurant,
  });

  const [cities, setCities] = useState<City[]>([]);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [activeRow, setActiveRow] = useState<Restaurant | null>(null);
  const [formState, setFormState] = useState<RestaurantFormState>(initialForm);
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
    const requiredValues = [
      formState.cityId,
      formState.name.trim(),
      formState.description.trim(),
      formState.priceTier,
      formState.rating,
      formState.openingHours.trim(),
      formState.imageUrl.trim(),
    ];

    if (requiredValues.some((value) => !value)) {
      setFormError("All fields are required.");
      return false;
    }

    const rating = Number(formState.rating);
    if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
      setFormError("Rating must be between 0 and 5.");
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
    description: formState.description.trim(),
    priceTier: formState.priceTier,
    rating: Number(formState.rating),
    openingHours: formState.openingHours.trim(),
    imageUrl: formState.imageUrl.trim(),
    lat: toCoord(formState.lat),
    long: toCoord(formState.long),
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
      toast.success("Restaurant created.");
      setIsCreateOpen(false);
      resetForm();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to create restaurant.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEdit = (row: Restaurant) => {
    setActiveRow(row);
    setFormState({
      cityId: row.cityId,
      name: row.name,
      description: row.description,
      priceTier: row.priceTier,
      rating: String(row.rating),
      openingHours: row.openingHours,
      imageUrl: row.imageUrl,
      lat: row.lat === null ? "" : String(row.lat),
      long: row.long === null ? "" : String(row.long),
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
      toast.success("Restaurant updated.");
      setIsEditOpen(false);
      setActiveRow(null);
      resetForm();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to update restaurant.");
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
      toast.success("Restaurant deleted.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete restaurant.");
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
            placeholder="Restaurant name"
          />
        </div>

        <div className="grid gap-2 md:col-span-2">
          <Label htmlFor={`${idPrefix}-description`}>Description</Label>
          <Textarea
            id={`${idPrefix}-description`}
            className="min-h-[100px]"
            value={formState.description}
            onChange={(event) =>
              setFormState((current) => ({ ...current, description: event.target.value }))
            }
            placeholder="Short restaurant description"
          />
        </div>

        <div className="grid gap-2">
          <Label>Price Tier</Label>
          <Select
            value={formState.priceTier}
            onValueChange={(value) =>
              setFormState((current) => ({
                ...current,
                priceTier: value as HotelCategory,
              }))
            }
          >
            <SelectTrigger className="bg-white">
              <SelectValue placeholder="Select price tier" />
            </SelectTrigger>
            <SelectContent>
              {hotelCategories.map((tier) => (
                <SelectItem key={tier} value={tier}>
                  {tier}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor={`${idPrefix}-rating`}>Rating</Label>
          <Input
            id={`${idPrefix}-rating`}
            type="number"
            min={0}
            max={5}
            step="0.1"
            value={formState.rating}
            onChange={(event) =>
              setFormState((current) => ({ ...current, rating: event.target.value }))
            }
            placeholder="0 - 5"
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor={`${idPrefix}-opening-hours`}>Opening Hours</Label>
          <Input
            id={`${idPrefix}-opening-hours`}
            value={formState.openingHours}
            onChange={(event) =>
              setFormState((current) => ({
                ...current,
                openingHours: event.target.value,
              }))
            }
            placeholder="e.g. 09:00 - 22:00"
          />
        </div>

        <div className="grid gap-2 md:col-span-2">
          <Label htmlFor={`${idPrefix}-image-url`}>Image URL</Label>
          <Input
            id={`${idPrefix}-image-url`}
            value={formState.imageUrl}
            onChange={(event) =>
              setFormState((current) => ({ ...current, imageUrl: event.target.value }))
            }
            placeholder="https://..."
          />
        </div>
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
        title="Restaurant"
        description="Maintain dining options with city, price tier, and rating details."
        createLabel="Create Restaurant"
        onCreate={() => {
          resetForm();
          setIsCreateOpen(true);
        }}
        icon={UtensilsCrossed}
        count={rows.length}
        iconColorClass="bg-gradient-to-br from-orange-500 to-red-600"
      />

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700">
          {error}
        </p>
      )}

      <Card className="overflow-hidden border-orange-200/70 bg-white/90 shadow-sm">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-orange-50/80">
              <TableRow>
                <TableHead>City</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Price Tier</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Opening Hours</TableHead>
                <TableHead>Tags</TableHead>
                <TableHead className="pr-4 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">
                    Loading restaurants...
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">
                    No restaurants available.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium">{row.city}</TableCell>
                    <TableCell>{row.name}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{row.priceTier}</Badge>
                    </TableCell>
                    <TableCell>{row.rating.toFixed(1)}</TableCell>
                    <TableCell>{row.openingHours}</TableCell>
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
        title="Create Restaurant"
        description="Add a restaurant record for a selected city."
        submitLabel="Create"
        onSubmit={handleCreate}
        isSubmitDisabled={isSubmitting}
      >
        {renderForm("restaurant-create")}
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
        title="Edit Restaurant"
        description="Update restaurant details."
        submitLabel="Save Changes"
        onSubmit={handleEdit}
        isSubmitDisabled={isSubmitting}
      >
        {renderForm("restaurant-edit")}
      </EntityFormDialog>

      <DeleteConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title="Delete restaurant"
        description={`This will permanently delete ${activeRow?.name ?? "this restaurant"}.`}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default RestaurantPage;
