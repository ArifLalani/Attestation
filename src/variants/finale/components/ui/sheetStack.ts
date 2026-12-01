"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * The sheets open at the moment, in the order they opened (2026-11-30). A sheet opened over another one (Filtres over
 * Tous les avis, an agency over the list of agencies, the details over a profile…) gets a back arrow, which closes just it,
 * and the X, which closes every sheet.
 */
type Entry = { id: number; close: () => void };
let stack: Entry[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const snapshot = () => stack;
const serverSnapshot: Entry[] = [];

export function useSheetStack(open: boolean, onClose: () => void) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  const [id] = useState(() => nextId++);
  useEffect(() => {
    if (!open) return;
    stack = [...stack, { id, close: () => closeRef.current() }];
    emit();
    return () => {
      stack = stack.filter((entry) => entry.id !== id);
      emit();
    };
  }, [open, id]);
  const entries = useSyncExternalStore(subscribe, snapshot, () => serverSnapshot);
  const index = open ? entries.findIndex((entry) => entry.id === id) : -1;
  return {
    /** Opened over another sheet. */
    stacked: index > 0,
    /** Its place in the stack: a sheet opened later always sits above (some sheets stay in the page while closed). */
    layer: Math.max(0, index),
    /** Closes this sheet and every one under it (the top one first). */
    closeAll: () => [...stack].reverse().forEach((entry) => entry.close()),
  };
}

/** Closes every open sheet, the top one first (2026-11-30: « Tous les avis » from a profile goes back to the page). */
export function closeAllSheets() {
  [...stack].reverse().forEach((entry) => entry.close());
}
