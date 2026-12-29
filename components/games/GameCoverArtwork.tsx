import React from "react";
import Image from "next/image";
import type { OxyainGame } from "@/lib/oxyain-data";
import { RacingSport3DSvg } from "@/components/icons/Racing3DIllustrations";

interface GameCoverArtworkProps {
  game: OxyainGame;
}

/**
 * Clean Apple-styled vertical game tile with subtle top-left Oxyain "O" badge
 * and studio 3D artwork (character renders or subject sculptures).
 */
export function GameCoverArtwork({ game }: GameCoverArtworkProps) {
  return (
    <div className="relative w-full aspect-[3/4] rounded-[18px] overflow-hidden bg-[#0A111A] border border-white/12 select-none">
      {game.engineType === "3d-arena" && game.defaultSport ? (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,163,101,0.28),#0A111A_74%)]"
          />
          <div className="relative h-full w-full flex items-center justify-center p-3">
            <div className="w-[94%] h-[68%] -mt-3 transition-transform duration-300 ios-spring group-hover:scale-105">
              <RacingSport3DSvg
                discipline={game.defaultSport}
                className="w-full h-full"
              />
            </div>
          </div>
        </>
      ) : game.isCharacterArt ? (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,163,101,0.24),#0A111A_75%)]"
          />
          <div className="relative h-full w-full flex items-center justify-center p-3">
            <div className="relative w-[84%] h-[68%] -mt-3 transition-transform duration-300 ios-spring group-hover:scale-105">
              <Image
                src={game.coverImage}
                alt={game.title}
                fill
                sizes="(max-width: 640px) 160px, 220px"
                className="object-contain"
              />
            </div>
          </div>
        </>
      ) : (
        <Image
          src={game.coverImage}
          alt={game.title}
          fill
          sizes="(max-width: 640px) 160px, 220px"
          className="object-cover transition-transform duration-500 ios-spring group-hover:scale-105"
        />
      )}

      {/* Subtle Bottom Scrim for 4.5:1+ Typography Legibility */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
      />

      {/* Minimal Top-Left Oxyain Emblem & Interactive 3D Badge */}
      <div className="absolute top-2.5 left-2.5 right-2.5 z-10 flex items-center justify-between gap-1">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-[11px] font-extrabold tracking-tight text-white">
          O
        </span>
        <span className="inline-flex items-center rounded-full bg-black/60 backdrop-blur-md border border-white/20 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#64D2FF]">
          {game.engineType === "3d-arena" ? "3D RACE" : "3D"}
        </span>
      </div>

      {/* Bottom Title Overlay */}
      <div className="absolute inset-x-0 bottom-0 z-10 p-3 text-left">
        <p className="text-[11px] font-medium text-white/75 truncate">
          {game.category}
        </p>
        <h3 className="text-[15px] sm:text-[16px] font-bold leading-tight text-white tracking-tight truncate">
          {game.title}
        </h3>
      </div>
    </div>
  );
}
