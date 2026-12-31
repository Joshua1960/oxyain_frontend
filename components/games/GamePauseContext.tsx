"use client";

import React, { createContext, useContext } from "react";

const GamePauseContext = createContext<boolean>(false);

export function GamePauseProvider({
  paused,
  children,
}: {
  paused: boolean;
  children: React.ReactNode;
}) {
  return (
    <GamePauseContext.Provider value={paused}>
      {children}
    </GamePauseContext.Provider>
  );
}

/**
 * Returns `true` when the enclosing game shell has paused gameplay
 * (manual Pause button, background tab visibility loss, or open Rules sheet).
 */
export function useGamePaused(): boolean {
  return useContext(GamePauseContext);
}
