import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api/client";

export type CrudResourceApi<T, CreatePayload, UpdatePayload = CreatePayload> = {
  list: () => Promise<T[]>;
  create: (payload: CreatePayload) => Promise<T>;
  update: (id: string, payload: UpdatePayload) => Promise<T>;
  remove: (id: string) => Promise<void>;
};

export interface UseCrudResourceResult<T, CreatePayload, UpdatePayload> {
  rows: T[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createRow: (payload: CreatePayload) => Promise<T>;
  updateRow: (id: string, payload: UpdatePayload) => Promise<T>;
  deleteRow: (id: string) => Promise<void>;
}

/**
 * Generic CRUD data hook backing every Admin dashboard page: fetches the
 * resource list on mount and refetches (rather than optimistically patching
 * local state) after every mutation, so the table always reflects the server.
 */
export function useCrudResource<T, CreatePayload, UpdatePayload = CreatePayload>(
  api: CrudResourceApi<T, CreatePayload, UpdatePayload>
): UseCrudResourceResult<T, CreatePayload, UpdatePayload> {
  // Callers pass a fresh `{list, create, update, remove}` object literal on
  // every render; a ref keeps `refresh`/`createRow`/etc. referentially
  // stable (so the fetch-on-mount effect below only runs once) while still
  // always calling the latest function references. The assignment happens
  // in an effect (not during render) since refs must only be written
  // outside of render.
  const apiRef = useRef(api);
  useEffect(() => {
    apiRef.current = api;
  });

  const [rows, setRows] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // No setState call happens synchronously before the first `await` here,
  // so invoking `refresh()` from the mount effect below doesn't trigger a
  // synchronous render during that effect — `isLoading` simply starts (and
  // stays) `true` until this first fetch resolves.
  const refresh = useCallback(async () => {
    try {
      const data = await apiRef.current.list();
      setRows(data);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load data.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createRow = useCallback(
    async (payload: CreatePayload) => {
      const created = await apiRef.current.create(payload);
      await refresh();
      return created;
    },
    [refresh]
  );

  const updateRow = useCallback(
    async (id: string, payload: UpdatePayload) => {
      const updated = await apiRef.current.update(id, payload);
      await refresh();
      return updated;
    },
    [refresh]
  );

  const deleteRow = useCallback(
    async (id: string) => {
      await apiRef.current.remove(id);
      await refresh();
    },
    [refresh]
  );

  return { rows, isLoading, error, refresh, createRow, updateRow, deleteRow };
}
