// Estado das telas de listas personalizadas.
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

import { useSession } from "@/features/auth/session";

import { errorMessage, listsApi } from "./api";
import type { CustomList, CustomListItem, CustomListSummary, ListInput, NewItemInput } from "./model";

type Load<T> = { data: T | null; isLoading: boolean; error: string | null };

/** Todas as listas do usuário. Recarrega sempre que a tela volta ao foco. */
export function useCustomLists() {
  const { token } = useSession();
  const [state, setState] = useState<Load<CustomListSummary[]>>({ data: null, isLoading: true, error: null });

  const reload = useCallback(async () => {
    if (!token) return;
    setState((s) => ({ ...s, isLoading: true, error: null }));
    try {
      const data = await listsApi.all(token);
      setState({ data, isLoading: false, error: null });
    } catch (e) {
      setState((s) => ({ ...s, isLoading: false, error: errorMessage(e) }));
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const create = useCallback(
    async (input: ListInput) => {
      if (!token) throw new Error("Entre de novo para continuar.");
      return listsApi.create(token, input);
    },
    [token],
  );

  return { ...state, reload, create };
}

const ORDER_DELAY_MS = 700;

/** Uma lista com os animes, com ações que atualizam a tela na hora e gravam em seguida. */
export function useCustomList(id: string) {
  const { token } = useSession();
  const [state, setState] = useState<Load<CustomList>>({ data: null, isLoading: true, error: null });
  const [actionError, setActionError] = useState<string | null>(null);
  const orderTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const confirmed = useRef<CustomList | null>(null);
  // Última versão mostrada na tela, para toques seguidos em subir/descer.
  const latest = useRef<CustomList | null>(null);
  useEffect(() => {
    latest.current = state.data;
  }, [state.data]);

  const apply = useCallback((list: CustomList) => {
    confirmed.current = list;
    setState({ data: list, isLoading: false, error: null });
  }, []);

  const reload = useCallback(async () => {
    if (!token) return;
    setState((s) => ({ ...s, isLoading: true, error: null }));
    try {
      apply(await listsApi.get(token, id));
    } catch (e) {
      setState((s) => ({ ...s, isLoading: false, error: errorMessage(e) }));
    }
  }, [token, id, apply]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  useEffect(
    () => () => {
      if (orderTimer.current) clearTimeout(orderTimer.current);
    },
    [],
  );

  /** Mostra a mudança na hora; se a API falhar, volta ao último estado confirmado. */
  const optimistic = useCallback(
    async (change: (list: CustomList) => CustomList, run: (token: string) => Promise<CustomList | void>) => {
      if (!token || !state.data) return;
      setActionError(null);
      setState((s) => (s.data ? { ...s, data: change(s.data) } : s));
      try {
        const result = await run(token);
        if (result) apply(result);
        else if (confirmed.current) confirmed.current = change(confirmed.current);
      } catch (e) {
        setActionError(errorMessage(e));
        if (confirmed.current) setState({ data: confirmed.current, isLoading: false, error: null });
      }
    },
    [token, state.data, apply],
  );

  const save = useCallback(
    (input: ListInput) =>
      optimistic(
        (l) => ({ ...l, ...input }),
        (t) => listsApi.update(t, id, input),
      ),
    [optimistic, id],
  );

  const removeList = useCallback(async () => {
    if (!token) return false;
    try {
      await listsApi.remove(token, id);
      return true;
    } catch (e) {
      setActionError(errorMessage(e));
      return false;
    }
  }, [token, id]);

  const setNote = useCallback(
    (itemId: string, note: string | null) =>
      optimistic(
        (l) => ({ ...l, items: l.items.map((i) => (i.id === itemId ? { ...i, note } : i)) }),
        (t) => listsApi.setNote(t, id, itemId, note).then(() => undefined),
      ),
    [optimistic, id],
  );

  const removeItem = useCallback(
    (itemId: string) =>
      optimistic(
        (l) => ({ ...l, items: l.items.filter((i) => i.id !== itemId) }),
        (t) => listsApi.removeItem(t, id, itemId).then(() => undefined),
      ),
    [optimistic, id],
  );

  /** Sobe (-1) ou desce (+1) um item. Toques seguidos viram uma chamada só. */
  const move = useCallback(
    (itemId: string, delta: -1 | 1) => {
      const current = latest.current;
      if (!token || !current) return;
      const items = [...current.items];
      const from = items.findIndex((i) => i.id === itemId);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= items.length) return;
      [items[from], items[to]] = [items[to], items[from]];
      const next = { ...current, items: items.map((i, position) => ({ ...i, position })) };
      latest.current = next;
      setActionError(null);
      setState({ data: next, isLoading: false, error: null });

      if (orderTimer.current) clearTimeout(orderTimer.current);
      orderTimer.current = setTimeout(async () => {
        try {
          apply(await listsApi.reorder(token, id, next.items.map((i) => i.id)));
        } catch (e) {
          setActionError(errorMessage(e));
          if (confirmed.current) apply(confirmed.current);
        }
      }, ORDER_DELAY_MS);
    },
    [token, id, apply],
  );

  const addItem = useCallback(
    async (item: NewItemInput) => {
      if (!token) return;
      setActionError(null);
      try {
        apply(await listsApi.addItem(token, id, item));
      } catch (e) {
        setActionError(errorMessage(e));
        throw e;
      }
    },
    [token, id, apply],
  );

  return { ...state, actionError, reload, save, removeList, setNote, removeItem, move, addItem };
}

export type { CustomListItem };
