"use client";

import { useState } from "react";
import { headArtFor } from "@/lib/football-heads/art-manifest";
import type { HeadClub, HeadPlayer } from "@/lib/football-heads/types";

export function HeadPortrait({ club: _club, player, className }: { club: HeadClub; player: HeadPlayer; className?: string }) {
  void _club;
  const art = headArtFor(player.id);
  return <Portrait key={`${player.id}:${art ?? "empty"}`} className={className} art={art} />;
}

function Portrait({ className, art }: { className?: string; art?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <svg viewBox="0 0 140 160" aria-hidden="true" className={className}>
      <ellipse cx="73" cy="149" rx="46" ry="6" fill="#000" opacity=".18" />
      <image href="/juegos/football-heads/original/boot.png" x="66" y="96" width="48" height="44" transform="rotate(-75 90 118)" preserveAspectRatio="xMidYMid meet" style={{ imageRendering: "pixelated" }} />
      {art && !failed && (
        <image
          href={art}
          x="2"
          y="-6"
          width="136"
          height="136"
          preserveAspectRatio="xMidYMid meet"
          style={{ imageRendering: art.includes("/2026-27/") ? "pixelated" : "auto" }}
          onError={() => setFailed(true)}
        />
      )}
    </svg>
  );
}
