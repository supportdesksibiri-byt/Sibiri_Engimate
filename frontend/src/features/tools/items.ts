import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/AuthProvider";
import { api } from "@/lib/api";

/** Kinds of saved work the server keeps for each student (see backend StudentItem). */
export type ItemKind =
  "saved" | "path" | "project" | "resume" | "placement" | "vault" | "studio" | "feed" | "github";

export type Item<T> = { id: string; key: string | null; data: T; updatedAt: string };

export const itemsApi = {
  list: <T>(kind: ItemKind) => api.request<Item<T>[]>(`/me/items/${kind}`),
  save: <T>(kind: ItemKind, data: T, key?: string) =>
    api.request<Item<T>>(`/me/items/${kind}`, { method: "POST", json: { key, data } }),
  update: <T>(kind: ItemKind, id: string, data: T) =>
    api.request<Item<T>>(`/me/items/${kind}/${id}`, { method: "PUT", json: { data } }),
  remove: (kind: ItemKind, id: string) =>
    api.request(`/me/items/${kind}/${id}`, { method: "DELETE" }),
};

/** A student's saved items of one kind, kept in their account on the server. */
export function useItems<T>(kind: ItemKind) {
  const { user } = useAuth();
  const client = useQueryClient();
  const queryKey = ["items", user?.id, kind];
  const list = useQuery({ queryKey, queryFn: () => itemsApi.list<T>(kind), enabled: !!user });
  const refresh = () => client.invalidateQueries({ queryKey });
  const save = useMutation({
    mutationFn: ({ data, key }: { data: T; key?: string }) => itemsApi.save(kind, data, key),
    onSuccess: refresh,
  });
  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: T }) => itemsApi.update(kind, id, data),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) => itemsApi.remove(kind, id),
    onSuccess: refresh,
  });
  return {
    items: list.data ?? [],
    isPending: list.isPending,
    isError: list.isError,
    save,
    update,
    remove,
  };
}
