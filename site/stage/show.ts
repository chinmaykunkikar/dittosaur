import { create } from "zustand";
import type { Printed } from "@/site/demo/sample";

export type Show = {
  yours: Printed | null;
  theirs: Printed | null;
  found: number | null;
  turn: number;
  from: { x: number; y: number } | null;
  words: number[];
  pair: number | null;
  stays: number | null;
};

export const useShow = create<Show>(() => ({
  yours: null,
  theirs: null,
  found: null,
  turn: 0,
  from: null,
  words: [],
  pair: null,
  stays: null,
}));
