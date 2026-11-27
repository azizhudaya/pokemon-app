"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { GameMode } from "@/types/team";

const GameModeContext = createContext<GameMode>("champions");

export function GameModeProvider({
  mode,
  children,
}: {
  mode: GameMode;
  children: ReactNode;
}) {
  return (
    <GameModeContext.Provider value={mode}>{children}</GameModeContext.Provider>
  );
}

export function useGameMode(): GameMode {
  return useContext(GameModeContext);
}
