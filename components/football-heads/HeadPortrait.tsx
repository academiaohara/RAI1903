"use client";

import { useEffect, useState } from "react";
import { headArtFor } from "@/lib/football-heads/art-manifest";
import type { HeadClub, HeadPlayer } from "@/lib/football-heads/types";

export function HeadPortrait({ club, player, className }: { club: HeadClub; player: HeadPlayer; className?: string }) {
  const art = headArtFor(player.id);
  // Reset readiness when switching players or replacing an art URL.
  return <Portrait key={`${player.id}:${art ?? "procedural"}`} club={club} player={player} className={className} art={art} />;
}

function Portrait({ club, player, className, art }: { club: HeadClub; player: HeadPlayer; className?: string; art?: string }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const showArt = loaded && !failed;
  useEffect(() => {
    if (!art) return;
    // Register before assigning src, including when SSR already cached the SVG image.
    const image = new Image();
    image.onload = () => setLoaded(true);
    image.onerror = () => setFailed(true);
    image.src = art;
    return () => { image.onload = null; image.onerror = null; };
  }, [art]);
  return (
    <svg viewBox="0 0 140 160" aria-hidden="true" className={className}>
      <ellipse cx="73" cy="149" rx="46" ry="6" fill="#000" opacity=".18" />
      <image href="/juegos/football-heads/original/boot.png" x="66" y="96" width="48" height="44" transform="rotate(-75 90 118)" preserveAspectRatio="xMidYMid meet" style={{ imageRendering: "pixelated" }} />
      <g visibility={showArt ? "hidden" : "visible"}>
      <path d="M48 111H94L88 123H53Z" fill={club.colors[0]} stroke="#101b31" strokeWidth="2" />
      <circle cx="29" cy="69" r="10" fill={player.skin} stroke="#101b31" strokeWidth="3" />
      <circle cx="109" cy="69" r="10" fill={player.skin} stroke="#101b31" strokeWidth="3" />
      <path d="M31 56Q27 17 69 15Q113 17 109 58L106 85Q101 117 70 119Q35 113 32 84Z" fill={player.skin} stroke="#101b31" strokeWidth="4" />
      {player.hairStyle !== "bald" && <path d={player.hairStyle === "curly" ? "M29 55Q18 43 31 35Q24 20 41 20Q44 6 58 14Q73 0 84 13Q104 6 107 24Q124 31 110 56L99 40Q79 45 58 35L39 48Z" : "M30 56Q19 20 58 13Q105 3 111 43L109 57L97 33Q70 46 42 32L37 58Z"} fill={player.hair} stroke="#101b31" strokeWidth="3" />}
      <path d="M43 58l17-3M81 55l16 4" stroke={player.hair} strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="52" cy="70" rx="8" ry="10" fill="white" />
      <ellipse cx="88" cy="70" rx="8" ry="10" fill="white" />
      <circle cx="55" cy="72" r="4" fill="#101b31" />
      <circle cx="91" cy="72" r="4" fill="#101b31" />
      <path d="M68 69l-5 16h12" fill="none" stroke="#101b31" strokeWidth="2.5" strokeLinecap="round" />
      {player.beard && <path d="M37 86q32 22 67-1q-3 31-34 33Q42 114 37 86" fill={player.hair} opacity=".85" />}
      <path d="M54 94q16 13 32-1" fill="white" stroke="#101b31" strokeWidth="3" strokeLinejoin="round" />
      </g>
      {art && !failed && <image href={art} x="2" y="-6" width="136" height="136" preserveAspectRatio="xMidYMid meet" style={{ imageRendering: art.includes("/2026-27/") ? "pixelated" : "auto" }} opacity={showArt ? 1 : 0} onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />}
    </svg>
  );
}
