"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { ArrowLeftRight, Plus, Search, X } from "lucide-react";
import { PlayerAvatar } from "@/components/squad/PlayerAvatar";
import type { SquadPlayer } from "@/types/squad";
import { SQUAD_POSITIONS, SQUAD_POSITION_LABELS } from "@/types/squad";
import { getPlayerDisplayName, getPlayerShortName, groupPlayersByPosition } from "@/lib/squad-utils";
import type { FormationId, FormationSlot } from "@/lib/lineup-formations";
import type { LineupPosition } from "@/lib/lineup-storage";

function useIsClient(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

/** Pointer travel (px) before a press counts as a drag instead of a click. */
const DRAG_THRESHOLD_PX = 6;

type DragState = {
  slotIndex: number;
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  x: number;
  y: number;
  moved: boolean;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

type PickerMode = "starter" | "substitute";

type DropdownState = {
  slotIndex: number;
  top: number;
  left: number;
  mode: PickerMode;
};

type LineupPitchProps = {
  formation: FormationId;
  slots: FormationSlot[];
  assignments: Array<string | null>;
  substitutes: Array<string | null>;
  positions: LineupPosition[];
  showSubstitutes: boolean;
  playersById: Map<string, SquadPlayer>;
  squad: SquadPlayer[];
  assignedIds: Set<string>;
  onPlayerAssign: (playerId: string, slotIndex: number) => void;
  onRemovePlayer: (slotIndex: number) => void;
  onSubstituteAssign: (playerId: string, slotIndex: number) => void;
  onRemoveSubstitute: (slotIndex: number) => void;
  onMoveSlot: (slotIndex: number, x: number, y: number) => void;
  onSwapSlots: (fromIndex: number, toIndex: number) => void;
  exportMode?: boolean;
};

export function LineupPitch({
  formation,
  slots,
  assignments,
  substitutes,
  positions,
  showSubstitutes,
  playersById,
  squad,
  assignedIds,
  onPlayerAssign,
  onRemovePlayer,
  onSubstituteAssign,
  onRemoveSubstitute,
  onMoveSlot,
  onSwapSlots,
  exportMode = false,
}: LineupPitchProps) {
  const [dropdown, setDropdown] = useState<DropdownState | null>(null);
  const [query, setQuery] = useState("");
  const isClient = useIsClient();
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pitchRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const groupedPlayers = useMemo(() => groupPlayersByPosition(squad), [squad]);
  const normalizedQuery = query.trim().toLowerCase();

  useEffect(() => {
    if (!dropdown) return;
    const close = () => setDropdown(null);
    window.addEventListener("scroll", close, { passive: true });
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close);
      window.removeEventListener("resize", close);
    };
  }, [dropdown]);

  const openDropdown = (slotIndex: number, mode: PickerMode) => {
    const el = slotRefs.current[slotIndex];
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dropWidth = 264;
    let top = rect.bottom + 6;
    let left = rect.left + rect.width / 2 - dropWidth / 2;
    left = Math.max(8, Math.min(window.innerWidth - dropWidth - 8, left));
    if (top + 340 > window.innerHeight) {
      top = Math.max(8, rect.top - 340 - 6);
    }
    setQuery("");
    setDropdown({ slotIndex, top, left, mode });
  };

  const slotPosition = (index: number) => positions[index] ?? slots[index];

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>, slotIndex: number) => {
    suppressClickRef.current = false;
    if (exportMode || event.button !== 0 || !assignments[slotIndex]) return;
    // The remove / substitute buttons inside the chip keep their own behaviour.
    if ((event.target as HTMLElement).closest("button")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const { x, y } = slotPosition(slotIndex);
    setDrag({
      slotIndex,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: x,
      originY: y,
      x,
      y,
      moved: false,
    });
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const rect = pitchRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
    setDropdown(null);
    setDrag({
      ...drag,
      moved: true,
      x: clamp(drag.originX + (dx / rect.width) * 100, 7, 93),
      y: clamp(drag.originY + (dy / rect.height) * 100, 7, 93),
    });
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    setDrag(null);
    if (!drag.moved) return;
    suppressClickRef.current = true;

    // Dropping a chip on top of another slot swaps them; anywhere else moves it freely.
    const targetIndex = slots.findIndex((_, index) => {
      if (index === drag.slotIndex) return false;
      const el = slotRefs.current[index];
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      const distance = Math.hypot(
        event.clientX - (rect.left + rect.width / 2),
        event.clientY - (rect.top + rect.height / 2),
      );
      return distance < rect.width * 0.4;
    });

    if (targetIndex >= 0) {
      onSwapSlots(drag.slotIndex, targetIndex);
    } else {
      onMoveSlot(drag.slotIndex, drag.x, drag.y);
    }
  };

  const handleSlotClick = (slotIndex: number) => {
    if (exportMode) return;
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    openDropdown(slotIndex, "starter");
  };

  const handleSubClick = (e: React.MouseEvent, slotIndex: number) => {
    if (exportMode) return;
    e.stopPropagation();
    openDropdown(slotIndex, "substitute");
  };

  const handleRemoveClick = (e: React.MouseEvent, slotIndex: number) => {
    if (exportMode) return;
    e.stopPropagation();
    onRemovePlayer(slotIndex);
  };

  const handlePlayerSelect = (playerId: string) => {
    if (!dropdown) return;
    if (dropdown.mode === "substitute") {
      onSubstituteAssign(playerId, dropdown.slotIndex);
    } else {
      onPlayerAssign(playerId, dropdown.slotIndex);
    }
    setDropdown(null);
  };

  const dropdownMode = dropdown?.mode ?? "starter";
  const dropdownSlotIndex = dropdown?.slotIndex ?? 0;
  const currentStarterId = assignments[dropdownSlotIndex];
  const currentSubId = substitutes[dropdownSlotIndex];

  return (
    <div className="lineup-pitch-shell">
      <div
        ref={pitchRef}
        className={`lineup-pitch${exportMode ? " lineup-pitch--export" : ""}`}
      >
        {slots.map((slot, index) => {
          const playerId = assignments[index];
          const player = playerId ? playersById.get(playerId) : undefined;
          const subId = substitutes[index];
          const sub = subId ? playersById.get(subId) : undefined;
          const isDragging = drag?.slotIndex === index && drag.moved;
          const position = isDragging ? drag : slotPosition(index);

          return (
            <div
              key={`${formation}-${index}`}
              ref={(el) => {
                slotRefs.current[index] = el;
              }}
              role={exportMode ? undefined : "button"}
              tabIndex={exportMode ? undefined : 0}
              onClick={exportMode ? undefined : () => handleSlotClick(index)}
              onKeyDown={
                exportMode
                  ? undefined
                  : (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSlotClick(index);
                      }
                    }
              }
              onPointerDown={(e) => handlePointerDown(e, index)}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={() => setDrag(null)}
              onDragStart={(e) => e.preventDefault()}
              className={`lineup-pitch-slot${player ? " lineup-pitch-slot--movable" : ""}${
                isDragging ? " lineup-pitch-slot--dragging" : ""
              }`}
              style={{ left: `${position.x}%`, top: `${position.y}%` }}
              aria-label={
                player
                  ? `${getPlayerShortName(player)}, cambiar`
                  : `${slot.label}, seleccionar jugador`
              }
            >
              {player ? (
                <div className="pitch-player-node">
                  <div className="pitch-player-photo">
                    <PlayerAvatar
                      player={player}
                      bare
                      placeholderTone="light"
                      imageClassName="object-cover object-[center_top]"
                      className="h-full w-full"
                    />
                  </div>
                  {!exportMode && (
                    <button
                      type="button"
                      className="pitch-player-remove"
                      onClick={(e) => handleRemoveClick(e, index)}
                      aria-label="Quitar jugador"
                    >
                      ×
                    </button>
                  )}
                  <span className="pitch-player-name">
                    {getPlayerShortName(player)}
                  </span>
                  {showSubstitutes &&
                    (sub ? (
                      <button
                        type="button"
                        className="pitch-player-sub-name"
                        onClick={(e) => handleSubClick(e, index)}
                        aria-label={`Suplente: ${getPlayerShortName(sub)}, cambiar`}
                      >
                        {!exportMode && <ArrowLeftRight className="h-2.5 w-2.5 shrink-0" aria-hidden />}
                        <span className="truncate">{getPlayerShortName(sub)}</span>
                      </button>
                    ) : (
                      !exportMode && (
                        <button
                          type="button"
                          className="pitch-player-sub-add"
                          onClick={(e) => handleSubClick(e, index)}
                          aria-label="Añadir suplente"
                        >
                          <Plus className="h-2.5 w-2.5" aria-hidden />
                          <span>Suplente</span>
                        </button>
                      )
                    ))}
                </div>
              ) : exportMode ? null : (
                <div className="pitch-slot-empty">
                  <span className="pitch-slot-add" aria-hidden="true">
                    +
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {isClient &&
        dropdown !== null &&
        !exportMode &&
        createPortal(
          <>
            <div
              className="fixed inset-0 z-[9998]"
              onClick={() => setDropdown(null)}
            />
            <div
              className="lineup-dropdown"
              style={{ top: dropdown.top, left: dropdown.left }}
            >
              <div className="lineup-dropdown-header">
                <span>
                  {dropdownMode === "substitute"
                    ? `Elige suplente — ${slots[dropdownSlotIndex]?.label}`
                    : `Elige jugador — ${slots[dropdownSlotIndex]?.label}`}
                </span>
                <button
                  type="button"
                  onClick={() => setDropdown(null)}
                  className="lineup-dropdown-close"
                  aria-label="Cerrar"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <label className="lineup-dropdown-search">
                <Search className="h-3.5 w-3.5" aria-hidden />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar nombre o dorsal"
                  className="lineup-dropdown-search-input"
                  aria-label="Buscar jugador"
                />
              </label>
              {dropdownMode === "starter" &&
                currentStarterId &&
                (() => {
                  const currentPlayer = playersById.get(currentStarterId);
                  return currentPlayer ? (
                    <div className="lineup-dropdown-current">
                      <button
                        type="button"
                        className="lineup-dropdown-remove-current"
                        onClick={() => {
                          onRemovePlayer(dropdownSlotIndex);
                          setDropdown(null);
                        }}
                      >
                        <X className="h-3 w-3" />
                        <span>
                          Quitar a {getPlayerShortName(currentPlayer)}
                        </span>
                      </button>
                    </div>
                  ) : null;
                })()}
              {dropdownMode === "substitute" &&
                currentSubId &&
                (() => {
                  const currentSub = playersById.get(currentSubId);
                  return currentSub ? (
                    <div className="lineup-dropdown-current">
                      <button
                        type="button"
                        className="lineup-dropdown-remove-current"
                        onClick={() => {
                          onRemoveSubstitute(dropdownSlotIndex);
                          setDropdown(null);
                        }}
                      >
                        <X className="h-3 w-3" />
                        <span>
                          Quitar suplente {getPlayerShortName(currentSub)}
                        </span>
                      </button>
                    </div>
                  ) : null;
                })()}
              {SQUAD_POSITIONS.map((position) => {
                const currentSlotPlayerId =
                  dropdownMode === "substitute" ? currentSubId : currentStarterId;
                const starterInSlot = assignments[dropdownSlotIndex];
                const list = groupedPlayers[position].filter((p) => {
                  if (
                    normalizedQuery &&
                    !getPlayerDisplayName(p).toLowerCase().includes(normalizedQuery) &&
                    String(p.dorsal) !== normalizedQuery
                  ) {
                    return false;
                  }
                  if (p.id === currentSlotPlayerId) return true;
                  if (dropdownMode === "substitute" && p.id === starterInSlot) return false;
                  return !assignedIds.has(p.id);
                });
                if (list.length === 0) return null;
                return (
                  <div key={position}>
                    <p className="lineup-dropdown-group-label">
                      {SQUAD_POSITION_LABELS[position]}
                    </p>
                    {list.map((player) => (
                      <button
                        key={player.id}
                        type="button"
                        className={`lineup-dropdown-player${
                          player.id === currentSlotPlayerId
                            ? " lineup-dropdown-player--current"
                            : ""
                        }`}
                        onClick={() => handlePlayerSelect(player.id)}
                      >
                        <span className="lineup-dropdown-dorsal">
                          {player.dorsal}
                        </span>
                        <div className="lineup-dropdown-avatar">
                          <PlayerAvatar
                            player={player}
                            bare
                            placeholderTone="dark"
                            className="h-full w-full"
                          />
                        </div>
                        <span className="lineup-dropdown-name">{getPlayerDisplayName(player)}</span>
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          </>,
          document.body,
        )}
    </div>
  );
}
