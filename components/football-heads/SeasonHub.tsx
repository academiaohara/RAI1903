"use client";

import { useRef, useState } from "react";
import { BarChart3, Gamepad2, ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUp, ChevronLeft, ChevronRight, Coins, Crosshair, Goal, MapPin, Plus, ScanFace, Shield, Trophy, X } from "lucide-react";
import { ALL_HEAD_CLUBS, COPA_STAGES, COPA_STAGE_LABELS, DEMO_SEASON, ITEM_HINTS, ITEM_IDS, ITEM_LABELS, ITEM_PRICES, MAX_ITEM_STOCK, MAX_UPGRADE_LEVEL, PLAYER_STATUS_META, SUPERCOPA_STAGE_LABELS, UPGRADE_HINTS, UPGRADE_LABELS, careerDivision, careerGroup, divisionTotalRounds, fixtureCompetition, fixtureLabel, isCupFixture, nextEuropeanCompetition, playerCondition, upgradeCost, type Career, type CareerFixture, type StandingRow, type SupercopaStage } from "@/lib/football-heads/season";
import { cupTheme } from "@/lib/football-heads/competition-theme";
import { DIVISIONS, type DivisionId } from "@/lib/football-heads/divisions";
import { EUROPEAN_CLUBS, EUROPEAN_COMPETITIONS, EUROPEAN_FIELDS, EUROPEAN_ROUNDS, EUROPEAN_TITLE_BERTHS, isEuropeanCompetition } from "@/lib/football-heads/europe";
import { EUROPEAN_KNOCKOUT, europeanLeagueCalendar, europeanLeagueDates, europeanStandings } from "@/lib/football-heads/european-season";
import type { HeadClub, HeadPlayer, ItemId, UpgradeId } from "@/lib/football-heads/types";
import { HeadPortrait } from "./HeadPortrait";
import styles from "./season-hub.module.css";

export interface SeasonHubProps {
  career: Career;
  club: HeadClub;
  player: HeadPlayer;
  opponent: HeadClub | null;
  opponentPlayer?: HeadPlayer;
  nextFixture: CareerFixture | null;
  standings: StandingRow[];
  stageLabel: string;
  group: 1 | 2;
  onPlayerChange: (id: string) => void;
  onGroupChange: (group: 1 | 2) => void;
  onPlay: () => void;
  onMenu: () => void;
  onTrophies: () => void;
  /** Upgrades and consumables are bought right here, from the player panel: there is no shop screen. */
  onUpgrade: (id: UpgradeId) => void;
  onItem: (id: ItemId) => void;
  onContinueSeason: () => void;
  onNewSeason: () => void;
}

const CLUBS_BY_ID = new Map([...ALL_HEAD_CLUBS, ...EUROPEAN_CLUBS].map((club) => [club.id, club]));
const ABILITIES: { id: UpgradeId; icon: typeof ArrowUp }[] = [
  { id: "speed", icon: ArrowRight },
  { id: "backtrack", icon: ArrowDownLeft },
  { id: "jump", icon: ArrowUp },
  { id: "power", icon: Crosshair },
];
const ITEM_ICONS: Record<ItemId, typeof ArrowUp> = { bigHead: ScanFace, smallGoal: Goal };

function ClubCrest({ club, className }: { club: HeadClub; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed || !club.crest.startsWith("/")) return <Shield className={className} style={{ color: club.colors[0] }} aria-hidden="true" />;
  // eslint-disable-next-line @next/next/no-img-element -- Local game crests also support the crest-file endpoint.
  return <img className={className} src={club.crest} alt="" onError={() => setFailed(true)} />;
}

function Crest({ club, className }: { club: HeadClub; className?: string }) {
  return <ClubCrest key={`${club.id}:${club.crest}`} club={club} className={className} />;
}

export function SeasonHub({ career, club, player, opponent, opponentPlayer, nextFixture, standings, stageLabel, group, onPlayerChange, onGroupChange, onPlay, onMenu, onTrophies, onUpgrade, onItem, onContinueSeason, onNewSeason }: SeasonHubProps) {
  const detailsRef = useRef<HTMLDialogElement>(null);
  const detailsTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [details, setDetails] = useState<"history" | "playoff" | "copa" | "supercopa" | "europe">("history");
  const selectedIndex = Math.max(0, club.players.findIndex((entry) => entry.id === player.id));
  const condition = playerCondition(career, player.id);
  const suspended = condition.suspendedMatches > 0;
  const complete = career.stage === "complete";
  const division = careerDivision(career);
  const competition = DIVISIONS[division];
  const grouped = division === "primera-rfef";
  const ownGroup = careerGroup(career);
  const totalRounds = divisionTotalRounds(career);
  const startYear = Number(DEMO_SEASON.split("-")[0]) + career.season - 1;
  const seasonLabel = `${startYear}/${String((startYear + 1) % 100).padStart(2, "0")}`;
  const nextDivision: DivisionId = career.promoted ? (division === "primera-rfef" ? "segunda" : "primera") : career.relegated ? (division === "primera" ? "segunda" : "primera-rfef") : division;
  const seasonOutcome = career.promoted ? "¡Ascenso conseguido!" : career.relegated ? "Toca volver más fuertes" : career.champion ? "¡Campeones de liga!" : "El próximo reto te espera";
  const seasonSummary = career.promoted || career.relegated ? `La próxima campaña jugarás en ${DIVISIONS[nextDivision].name}.` : career.champion ? "Has llegado a lo más alto. Ahora toca defender el título." : `Una nueva oportunidad en ${competition.name}.`;
  const europeanQualification = nextEuropeanCompetition(career);
  const europeanCompetition = career.europeanCompetition && EUROPEAN_COMPETITIONS[career.europeanCompetition];
  const leagueFormat = career.europeanFormat === "league";
  const europeanField = !leagueFormat && career.europeanFullDraw && career.europeanCompetition
    ? EUROPEAN_FIELDS[career.europeanCompetition] : [];
  const isHome = nextFixture?.homeId === club.id;
  const home = nextFixture ? CLUBS_BY_ID.get(nextFixture.homeId) : undefined;
  const away = nextFixture ? CLUBS_BY_ID.get(nextFixture.awayId) : undefined;
  const ownAggregateLead = nextFixture ? nextFixture.aggregateLead * (isHome ? 1 : -1) : 0;
  const nextComp = nextFixture ? fixtureCompetition(nextFixture) : "league";
  const featuredRival = isEuropeanCompetition(nextComp) ? opponentPlayer : undefined;
  const nextTheme = cupTheme(nextComp);
  const nextKicker = nextTheme?.name.toUpperCase() ?? "PRÓXIMO PARTIDO";
  const playoffFixtures = career.fixtures.filter((fixture) => fixtureCompetition(fixture) === "playoff");
  const copaFixtures = career.fixtures.filter((fixture) => fixtureCompetition(fixture) === "copa");
  const supercopaFixtures = career.fixtures.filter((fixture) => fixtureCompetition(fixture) === "supercopa");
  const europeanFixtures = career.fixtures.filter((fixture) => isEuropeanCompetition(fixtureCompetition(fixture)));
  const resultsById = new Map(career.results.map((result) => [result.fixtureId, result]));
  const copaWinnerClub = career.copaWinner ? CLUBS_BY_ID.get(career.copaWinner) : undefined;
  const supercopaWinnerClub = career.supercopaWinner ? CLUBS_BY_ID.get(career.supercopaWinner) : undefined;
  const europeanWinnerClub = career.europeanWinner ? CLUBS_BY_ID.get(career.europeanWinner) : undefined;
  const isEuropeanDetails = details === "europe";
  const europeanTable = isEuropeanDetails && leagueFormat && career.europeanCompetition
    ? europeanStandings(career, career.europeanCompetition) : [];
  const europeanOwnLeague = isEuropeanDetails && leagueFormat && career.europeanCompetition
    ? europeanLeagueCalendar(career, career.europeanCompetition).filter(({ homeId, awayId }) => homeId === club.id || awayId === club.id) : [];
  const europeanPosition = europeanTable.find((row) => row.clubId === club.id);
  const europeanLeagueComplete = europeanPosition && europeanPosition.played === europeanOwnLeague.length;
  const cupName = isEuropeanDetails ? europeanCompetition?.name ?? "Europa" : "Copa del Rey";
  const cupRounds = isEuropeanDetails ? leagueFormat ? EUROPEAN_KNOCKOUT : EUROPEAN_ROUNDS : COPA_STAGES.map((stage) => ({ stage, label: COPA_STAGE_LABELS[stage] }));

  const [mobilePanel, setMobilePanel] = useState<"match" | "player" | "table">("match");
  const ownStandingRow = standings.find((row) => row.clubId === club.id);

  function changePlayer(direction: -1 | 1) {
    if (!club.players.length) return;
    const next = club.players[(selectedIndex + direction + club.players.length) % club.players.length];
    onPlayerChange(next.id);
  }

  function openDetails(next: typeof details, trigger: HTMLButtonElement) {
    detailsTriggerRef.current = trigger;
    setDetails(next);
    if (!detailsRef.current?.open) detailsRef.current?.showModal();
  }

  return (
    <section className={styles.hub} aria-label={`Temporada ${career.season} de ${club.name}`}>
      <header className={styles.header}>
        <button type="button" className={styles.menuButton} onClick={onMenu}><ArrowLeft size={16} /> Menú</button>
        <div className={styles.heading}><span>{seasonLabel} · {competition.name}{grouped ? ` · Grupo ${ownGroup === 1 ? "I" : "II"}` : ""}</span><h1>{club.shortName}</h1></div>
        <div className={styles.headerExtras}>
          <div className={styles.detailActions}>
            <button type="button" onClick={onTrophies}>Vitrina de trofeos</button>
            {career.history.length > 0 && <button type="button" aria-haspopup="dialog" onClick={(event) => openDetails("history", event.currentTarget)}>Palmarés</button>}
            {copaFixtures.length > 0 && <button type="button" aria-haspopup="dialog" onClick={(event) => openDetails("copa", event.currentTarget)}>Copa del Rey</button>}
            {supercopaFixtures.length > 0 && <button type="button" aria-haspopup="dialog" onClick={(event) => openDetails("supercopa", event.currentTarget)}>Supercopa</button>}
            {europeanCompetition && <button type="button" aria-haspopup="dialog" onClick={(event) => openDetails("europe", event.currentTarget)}>{europeanCompetition.name}</button>}
            {playoffFixtures.length > 0 && <button type="button" aria-haspopup="dialog" onClick={(event) => openDetails("playoff", event.currentTarget)}>Playoff</button>}
          </div>
          <span className={styles.stage}>{stageLabel}</span>
        </div>
      </header>

      <nav className={styles.mobilePanels} aria-label="Secciones de temporada">
        <button type="button" aria-pressed={mobilePanel === "match"} onClick={() => setMobilePanel("match")}><Gamepad2 size={17} /><span>Partido</span></button>
        <button type="button" aria-pressed={mobilePanel === "player"} onClick={() => setMobilePanel("player")}>
          <ScanFace size={17} />
          <span>Vestuario</span>
          {suspended ? <em className={`${styles.tabBadge} ${styles.tabBadgeWarn}`} aria-label="Jugador sancionado">!</em> : <em className={styles.tabBadge}>{career.coins}</em>}
        </button>
        <button type="button" aria-pressed={mobilePanel === "table"} onClick={() => setMobilePanel("table")}>
          <BarChart3 size={17} />
          <span>Clasificación</span>
          {ownStandingRow && ownStandingRow.played > 0 && <em className={styles.tabBadge}>{ownStandingRow.position}º</em>}
        </button>
      </nav>
      <div className={styles.columns} data-panel={mobilePanel}>
        <section className={`${styles.panel} ${styles.playerPanel}`} aria-labelledby="season-player-title">
          <div className={styles.panelTitle}><h2 id="season-player-title">Tu jugador</h2><span>{selectedIndex + 1} / {club.players.length}</span></div>
          <div className={styles.playerPicker} tabIndex={0} role="group" aria-label="Seleccionar jugador" aria-describedby="season-player-help" onKeyDown={(event) => {
            if (event.target !== event.currentTarget) return;
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); changePlayer(event.key === "ArrowLeft" ? -1 : 1); }
          }}>
            <span id="season-player-help" className={styles.srOnly}>Usa las flechas izquierda y derecha para cambiar de jugador.</span>
            <button type="button" className={styles.arrowButton} onClick={() => changePlayer(-1)} disabled={club.players.length < 2} aria-label="Jugador anterior"><ChevronLeft size={25} /></button>
            <HeadPortrait club={club} player={player} className={styles.portrait} />
            <button type="button" className={styles.arrowButton} onClick={() => changePlayer(1)} disabled={club.players.length < 2} aria-label="Jugador siguiente"><ChevronRight size={25} /></button>
          </div>
          <div className={styles.playerIdentity} aria-live="polite">
            <h3>{player.name}</h3>
            <div className={styles.statusRow}>
              <span className={`${styles.statusPill} ${condition.yellowCards >= 4 ? styles.statusWarn : styles.statusNeutral}`} title="Ciclo de 5 amarillas = 1 partido de sanción">
                🟨 {condition.yellowCards}/5
              </span>
              {suspended && (
                <span className={`${styles.statusPill} ${styles.statusBad}`} title="No puede jugar hasta cumplir sanción">
                  🟥 Sancionado ({condition.suspendedMatches}p)
                </span>
              )}
              {condition.statuses.map((entry) => {
                const meta = PLAYER_STATUS_META[entry.id];
                return (
                  <span key={entry.id} className={`${styles.statusPill} ${meta.tone === "good" ? styles.statusGood : styles.statusBad}`} title={meta.description}>
                    {meta.shortLabel} ({entry.matchesLeft}p)
                  </span>
                );
              })}
            </div>
          </div>
          <div className={styles.abilities}>
            <p className={styles.subheading}>Mejoras de este jugador</p>
            {ABILITIES.map(({ id, icon: Icon }) => {
              const level = career.upgrades[id];
              return <div className={styles.ability} key={id} aria-label={`${UPGRADE_LABELS[id]}: mejora nivel ${level} de ${MAX_UPGRADE_LEVEL}`}>
                <Icon size={14} aria-hidden="true" /><span>{UPGRADE_LABELS[id]}</span>
                <div className={styles.levels} aria-hidden="true">{Array.from({ length: MAX_UPGRADE_LEVEL }, (_, index) => <i key={index} className={index < level ? styles.filled : undefined} />)}</div>
                <strong>{level}<small>/{MAX_UPGRADE_LEVEL}</small></strong>
                {(() => {
                  const price = upgradeCost(level, id);
                  const maxed = level >= MAX_UPGRADE_LEVEL;
                  return <button type="button" className={styles.buy} disabled={complete || maxed || career.coins < price} onClick={() => onUpgrade(id)} title={UPGRADE_HINTS[id]}
                    aria-label={maxed ? `${UPGRADE_LABELS[id]} al máximo` : `Mejorar ${UPGRADE_LABELS[id]} de ${player.name} por ${price} monedas`}>
                    {maxed ? "MÁX" : <><Plus size={11} strokeWidth={3} />{price}</>}
                  </button>;
                })()}
              </div>;
            })}
          </div>
          <div className={styles.wallet}><Coins size={17} /><strong>{career.coins}</strong><span>monedas</span></div>
          <div className={styles.consumables} aria-label="Consumibles de este jugador">
            {ITEM_IDS.map((id) => {
              const Icon = ITEM_ICONS[id];
              const stock = career.items[id];
              const full = stock >= MAX_ITEM_STOCK;
              return <div className={styles.ability} key={id}>
                <Icon size={14} aria-hidden="true" /><span title={ITEM_HINTS[id]}>{ITEM_LABELS[id]}</span>
                <em className={styles.stock}>{id === "bigHead" ? <><span className={styles.keyOnly}>tecla B</span><span className={styles.touchOnly}>en partido</span></> : "1 partido"}</em>
                <strong>×{stock}</strong>
                <button type="button" className={styles.buy} disabled={complete || full || career.coins < ITEM_PRICES[id]} onClick={() => onItem(id)} title={ITEM_HINTS[id]}
                  aria-label={full ? `${ITEM_LABELS[id]}: máximo de ${MAX_ITEM_STOCK}` : `Comprar ${ITEM_LABELS[id]} para ${player.name} por ${ITEM_PRICES[id]} monedas`}>
                  {full ? "MÁX" : <><Plus size={11} strokeWidth={3} />{ITEM_PRICES[id]}</>}
                </button>
              </div>;
            })}
          </div>
          <p className={styles.walletNote}>Solo el jugador que disputa el partido gana monedas; lo que compras aquí solo lo paga y lo usa {player.name.split(" ")[0]}.</p>
        </section>

        <section className={`${styles.panel} ${styles.matchPanel}`} aria-label={complete ? "Final de temporada" : "Próximo partido"}>
          {complete ? <div className={styles.seasonEnd}>
            <Trophy size={52} strokeWidth={1.6} />
            <span className={styles.kicker}>TEMPORADA {career.season} COMPLETADA</span>
            <h2>{seasonOutcome}</h2>
            <p>{seasonSummary}</p>
            {europeanQualification && <p><strong>Clasificado para {EUROPEAN_COMPETITIONS[europeanQualification].name} la próxima temporada.</strong></p>}
            <button type="button" className={styles.playButton} onClick={onContinueSeason}>Siguiente temporada <ArrowRight size={19} /></button>
            <small>Conservas monedas y consumibles. Las mejoras de los tres jugadores se reinician.</small>
            <button type="button" className={styles.newSeasonButton} onClick={onNewSeason}>Nueva temporada / cambiar club</button>
          </div> : <>
            <div className={styles.nextMatch}>
              <span className={styles.kicker}>{nextKicker}</span>
              <span className={styles.fixtureStage}>{nextFixture ? fixtureLabel(nextFixture, totalRounds) : stageLabel}</span>
              {opponent ? <>
                {featuredRival ? <HeadPortrait club={opponent} player={featuredRival} className={styles.opponentCrest} /> : <Crest club={opponent} className={styles.opponentCrest} />}
                <h2>{opponent.shortName}</h2>
                {featuredRival && <p className={styles.featuredRival}>{featuredRival.name} · {featuredRival.number}</p>}
                <span className={styles.venue}><MapPin size={12} /> {nextComp === "supercopa" || nextFixture?.stage === "europe-final" ? "Sede neutral · Partido único" : isHome ? "Juegas en casa" : "Juegas fuera"}</span>
              </> : <><Trophy className={styles.opponentCrest} /><h2>Sin partido pendiente</h2></>}
              {home && away && <div className={styles.fixtureNames}><span>{home.shortName}</span><b>VS</b><span>{away.shortName}</span></div>}
              {nextFixture && isCupFixture(nextFixture) && (nextFixture.leg === 2 || !nextFixture.leg && nextFixture.requiresWinner) && <p className={styles.aggregate}>{nextFixture.leg === 2 ? "Prórroga y gol de oro si el global se iguala" : "Partido único · Prórroga y gol de oro si empatan"}</p>}
              {nextFixture?.leg === 2 && <p className={styles.aggregate}>{ownAggregateLead === 0 ? "Global empatado" : `Global: ${Math.abs(ownAggregateLead)} ${Math.abs(ownAggregateLead) === 1 ? "gol" : "goles"} ${ownAggregateLead > 0 ? "a favor" : "en contra"}`}</p>}
            </div>
            <div className={styles.kickoff}>
              {career.teamBonus?.id === "manager_talk" && (
                <p className={styles.teamBonusBanner}>Charla del míster activa: +25% monedas si ganas</p>
              )}
              {career.lastEvents && career.lastEvents.length > 0 && (
                <ul className={styles.eventFeed} aria-label="Novedades del vestuario">
                  {career.lastEvents.map((event) => (
                    <li key={event.id} className={event.tone === "good" ? styles.eventGood : event.tone === "bad" ? styles.eventBad : styles.eventNeutral}>
                      <strong>{event.title}</strong>
                      <span>{event.consequence ?? event.description}</span>
                    </li>
                  ))}
                </ul>
              )}
              <button type="button" className={styles.playButton} onClick={onPlay} disabled={!nextFixture || !opponent || suspended}>
                {suspended ? "Jugador sancionado" : <>Jugar partido <ArrowRight size={21} /></>}
              </button>
              <p className={styles.fieldHint}>{suspended ? "Cambia a otro jugador del vestuario para poder disputar el partido" : "Campo por sorteo antes del saque"}</p>
              <div className={styles.settings} aria-label="Reglas de temporada"><span>{nextTheme?.name ?? competition.name}</span><span>60 s · Clásico · dificultad automática</span></div>
              <p className={styles.controls}>← → moverse · ↑ saltar · Espacio chutar</p>
            </div>
          </>}
        </section>

        <section className={`${styles.panel} ${styles.standingsPanel}`} aria-labelledby="season-standings-title">
          <div className={styles.tableHeading}>
            <h2 id="season-standings-title">Clasificación</h2>
            {grouped && <div className={styles.groupSwitch} role="group" aria-label="Grupo de la clasificación">{([1, 2] as const).map((value) => <button type="button" key={value} aria-pressed={group === value} onClick={() => onGroupChange(value)}>Grupo {value === 1 ? "I" : "II"}</button>)}</div>}
          </div>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption className={styles.srOnly}>Clasificación de {competition.name}{grouped ? `, grupo ${group === 1 ? "I" : "II"}` : ""}</caption>
              <thead><tr><th scope="col" aria-label="Posición">#</th><th scope="col">Equipo</th><th scope="col"><abbr title="Partidos jugados">PJ</abbr></th><th scope="col"><abbr title="Diferencia de goles">DG</abbr></th><th scope="col"><abbr title="Puntos">Pts</abbr></th></tr></thead>
              <tbody>{standings.map((row) => {
                const team = CLUBS_BY_ID.get(row.clubId);
                const own = row.clubId === club.id;
                const rival = row.clubId === opponent?.id;
                const zone = grouped ? row.position === 1 ? styles.promotion : row.position <= 5 ? styles.playoff : "" : division === "segunda" ? row.position <= 2 ? styles.promotion : row.position <= 6 ? styles.playoff : row.position >= 19 ? styles.relegation : "" : row.position === 1 ? styles.promotion : row.position >= 18 ? styles.relegation : "";
                return <tr key={row.clubId} className={own ? styles.ownRow : rival ? styles.opponentRow : undefined} aria-current={own ? "true" : undefined}>
                  <td className={`${styles.position} ${zone}`}>{row.position}</td>
                  <th scope="row" title={team?.name ?? row.clubId}><span className={styles.teamName}>{team && <Crest club={team} className={styles.tableCrest} />}<span>{team?.shortName ?? row.clubId}</span>{own && <small>TÚ</small>}</span></th>
                  <td>{row.played}</td><td>{row.goalDifference > 0 ? "+" : ""}{row.goalDifference}</td><td className={styles.points}>{row.points}</td>
                </tr>;
              })}</tbody>
            </table>
          </div>
          <div className={styles.splitStandings}>
            {([standings.slice(0, Math.ceil(standings.length / 2)), standings.slice(Math.ceil(standings.length / 2))] as const).map((halfRows, halfIndex) => (
              <table key={halfIndex} className={`${styles.table} ${styles.splitTable}`}>
                <thead><tr><th>#</th><th>Equipo</th><th>PJ</th><th>DG</th><th>Pts</th></tr></thead>
                <tbody>{halfRows.map((row) => {
                  const team = CLUBS_BY_ID.get(row.clubId);
                  const own = row.clubId === club.id;
                  const rival = row.clubId === opponent?.id;
                  const zone = grouped ? row.position === 1 ? styles.promotion : row.position <= 5 ? styles.playoff : "" : division === "segunda" ? row.position <= 2 ? styles.promotion : row.position <= 6 ? styles.playoff : row.position >= 19 ? styles.relegation : "" : row.position === 1 ? styles.promotion : row.position >= 18 ? styles.relegation : "";
                  return <tr key={row.clubId} className={own ? styles.ownRow : rival ? styles.opponentRow : undefined}>
                    <td className={`${styles.position} ${zone}`}>{row.position}</td>
                    <th scope="row"><span className={styles.teamName}>{team && <Crest club={team} className={styles.tableCrest} />}<span>{team?.shortName ?? row.clubId}</span>{own && <small>TÚ</small>}</span></th>
                    <td>{row.played}</td><td>{row.goalDifference > 0 ? "+" : ""}{row.goalDifference}</td><td className={styles.points}>{row.points}</td>
                  </tr>;
                })}</tbody>
              </table>
            ))}
          </div>
          <div className={styles.legend}><span><i className={styles.promotion} /> {division === "primera" ? "Campeón" : "Ascenso"}</span>{division !== "primera" && <span><i className={styles.playoff} /> Playoff</span>}{!grouped && <span><i className={styles.relegation} /> Descenso</span>}{grouped && <span>Sin descenso</span>}</div>
          {division === "primera" && <p className={styles.legend}>Los cuatro primeros van a Champions. El mejor de los restantes y el campeón de Copa van a Europa League. La siguiente plaza de liga va a Conference. Si el campeón de Copa ya está en Champions, su plaza pasa a la liga.</p>}
        </section>
      </div>

      <dialog ref={detailsRef} className={styles.detailDialog} aria-labelledby="season-detail-title" aria-describedby="season-detail-intro" onClose={() => {
        if (detailsTriggerRef.current?.isConnected) detailsTriggerRef.current.focus({ preventScroll: true });
      }}>
        <header className={styles.detailHeader}>
          <div>
            <span className={styles.kicker}>TU TEMPORADA</span>
            <h2 id="season-detail-title">
              {details === "history" ? "Palmarés" : details === "copa" || isEuropeanDetails ? cupName : details === "supercopa" ? "Supercopa de España" : "Resultados del playoff"}
            </h2>
          </div>
          <form method="dialog"><button type="submit" className={styles.closeDetails} aria-label="Cerrar ventana">Cerrar <X size={17} /></button></form>
        </header>
        <div className={styles.detailContent}>
          <p id="season-detail-intro" className={styles.detailIntro}>
            {details === "history"
              ? "El recorrido de tus temporadas anteriores."
              : details === "copa"
                ? copaWinnerClub
                  ? `Campeón de Copa del Rey: ${copaWinnerClub.name}.`
                  : `Eliminatorias de la Copa del Rey (temporada ${career.season}). Partido único en casa del club de menor categoría.`
                : details === "supercopa"
                  ? supercopaWinnerClub
                    ? `Campeón de la Supercopa de España: ${supercopaWinnerClub.name}.`
                    : `Final Four de la Supercopa de España (temporada ${career.season}).`
                  : isEuropeanDetails
                    ? europeanWinnerClub ? `Campeón de ${cupName}: ${europeanWinnerClub.name}.`
                      : leagueFormat && career.europeanCompetition
                        ? `Fase de liga de ${europeanLeagueDates(career.europeanCompetition).length} jornadas y 36 clubes. Los ocho primeros pasan a octavos; del 9.º al 24.º juegan el playoff.`
                        : `Tu club y siete rivales en eliminatorias a partido único desde cuartos. El sorteo se abre tras la jornada ${EUROPEAN_ROUNDS[0].round}.`
                    : `Todas las eliminatorias del playoff de ascenso (temporada ${career.season}). Tu equipo aparece destacado.`}
          </p>
          {isEuropeanDetails && career.europeanCompetition && <p className={styles.detailIntro}>
            El campeón obtiene plaza en {EUROPEAN_COMPETITIONS[EUROPEAN_TITLE_BERTHS[career.europeanCompetition]].name} la próxima temporada.
          </p>}
          {isEuropeanDetails && europeanField.length > 0 && <details className={styles.europeanField}>
            <summary>{europeanField.length} clubes en el sorteo · {DEMO_SEASON.replace("-", "/")}</summary>
            <ul>{europeanField.map((id) => <li key={id}>{CLUBS_BY_ID.get(id)?.name ?? id}</li>)}</ul>
          </details>}
          {europeanTable.length > 0 && <details className={styles.europeanField} open>
            <summary>Clasificación europea · {europeanTable.length} clubes</summary>
            {europeanLeagueComplete && <p className={styles.detailIntro}>
              {europeanPosition.position <= 8 ? "Clasificado directamente para octavos." : europeanPosition.position <= 24 ? "Clasificado para el playoff de acceso a octavos." : "Eliminado en la fase de liga."}
            </p>}
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead><tr><th scope="col">#</th><th scope="col">Equipo</th><th scope="col">PJ</th><th scope="col">DG</th><th scope="col">Pts</th></tr></thead>
                <tbody>{europeanTable.map((row) => {
                  const zone = row.position <= 8 ? styles.promotion : row.position <= 24 ? styles.playoff : styles.relegation;
                  return <tr key={row.clubId} className={row.clubId === club.id ? styles.ownRow : undefined}>
                    <td className={`${styles.position} ${zone}`}>{row.position}</td>
                    <th scope="row">{CLUBS_BY_ID.get(row.clubId)?.name ?? row.clubId}</th>
                    <td>{row.played}</td><td>{row.goalDifference}</td><td>{row.points}</td>
                  </tr>;
                })}</tbody>
              </table>
            </div>
            <p className={styles.legend}><span><i className={styles.promotion} /> Octavos</span><span><i className={styles.playoff} /> Playoff</span><span><i className={styles.relegation} /> Eliminación</span></p>
          </details>}
          {europeanOwnLeague.length > 0 && <details className={styles.europeanField}>
            <summary>Tus partidos de la fase de liga</summary>
            <ol className={styles.europeanMatchdays}>{europeanOwnLeague.map((fixture) => {
              const home = CLUBS_BY_ID.get(fixture.homeId);
              const away = CLUBS_BY_ID.get(fixture.awayId);
              const score = resultsById.get(fixture.id);
              return <li key={fixture.id}>
                <span>Jornada {fixture.matchday}</span><strong>{home?.shortName} {score ? `${score.homeGoals}–${score.awayGoals}` : "–"} {away?.shortName}</strong>
              </li>;
            })}</ol>
          </details>}
          {details === "history" ? <div className={styles.historyWrap}>
            <table className={styles.historyTable}>
              <caption className={styles.srOnly}>Resultados de las temporadas anteriores</caption>
              <thead><tr><th scope="col">Temp.</th><th scope="col">Equipo</th><th scope="col">División</th><th scope="col">Puesto</th><th scope="col">Pts</th><th scope="col">Resultado</th></tr></thead>
              <tbody>{career.history.map((record) => {
                const team = CLUBS_BY_ID.get(record.clubId);
                const cupBadges = [record.copaWinner ? "Copa del Rey" : null, record.supercopaWinner ? "Supercopa" : null, record.europeanTitle ? EUROPEAN_COMPETITIONS[record.europeanTitle].name : null].filter(Boolean).join(" · ");
                return <tr key={record.season}>
                  <th scope="row">{record.season}</th>
                  <td><span className={styles.historyClub}>{team && <Crest club={team} className={styles.tableCrest} />}{team?.shortName ?? record.clubId}</span></td>
                  <td>{DIVISIONS[record.division ?? "primera-rfef"].name}</td>
                  <td>{record.position}º</td><td>{record.points}</td>
                  <td className={record.promoted || record.champion || cupBadges ? styles.historyPromotion : undefined}>
                    {record.promoted ? record.finishReason === "direct" ? "Ascenso directo" : "Ascenso por playoff" : record.relegated ? "Descenso" : record.champion ? "Campeón" : record.finishReason === "eliminated" ? "Eliminado en playoff" : record.division === "primera-rfef" || !record.division ? "Sin ascenso" : "Permanencia"}
                    {cupBadges ? ` · 🏆 ${cupBadges}` : ""}
                  </td>
                </tr>;
              })}</tbody>
            </table>
          </div> : details === "copa" || isEuropeanDetails ? <div className={styles.playoffRounds}>
            {[...cupRounds].reverse().map(({ stage, label }) => {
              const fixtures = (isEuropeanDetails ? europeanFixtures : copaFixtures).filter((fixture) => fixture.stage === stage);
              if (!fixtures.length) return null;
              return <section key={stage} aria-label={label}>
                <h3>{label}</h3>
                <ul className={styles.playoffMatches}>{fixtures.map((fixture) => {
                  const homeTeam = CLUBS_BY_ID.get(fixture.homeId);
                  const awayTeam = CLUBS_BY_ID.get(fixture.awayId);
                  const result = resultsById.get(fixture.id);
                  const ownMatch = fixture.homeId === club.id || fixture.awayId === club.id;
                  const pending = fixture.id === nextFixture?.id;
                  return <li key={fixture.id} className={ownMatch ? styles.ownMatch : undefined}>
                    <div className={styles.playoffMatchMeta}><span>{fixture.leg ? fixture.leg === 1 ? "Ida" : "Vuelta" : cupName}</span><span>{pending ? "Próximo partido" : result ? "Finalizado" : "Pendiente"}</span></div>
                    <div className={styles.playoffScore}>
                      <span className={styles.playoffHome}>{homeTeam && <Crest club={homeTeam} className={styles.tableCrest} />}{homeTeam?.shortName ?? fixture.homeId}</span>
                      <strong>{result ? `${result.homeGoals} — ${result.awayGoals}` : "—"}</strong>
                      <span className={styles.playoffAway}>{awayTeam?.shortName ?? fixture.awayId}{awayTeam && <Crest club={awayTeam} className={styles.tableCrest} />}</span>
                    </div>
                  </li>;
                })}</ul>
              </section>;
            })}
          </div> : details === "supercopa" ? <div className={styles.playoffRounds}>
            {(["supercopa-final", "supercopa-sf"] as SupercopaStage[]).map((stage) => {
              const fixtures = supercopaFixtures.filter((fixture) => fixture.stage === stage);
              if (!fixtures.length) return null;
              return <section key={stage} aria-label={SUPERCOPA_STAGE_LABELS[stage]}>
                <h3>{SUPERCOPA_STAGE_LABELS[stage]}</h3>
                <ul className={styles.playoffMatches}>{fixtures.map((fixture) => {
                  const homeTeam = CLUBS_BY_ID.get(fixture.homeId);
                  const awayTeam = CLUBS_BY_ID.get(fixture.awayId);
                  const result = resultsById.get(fixture.id);
                  const ownMatch = fixture.homeId === club.id || fixture.awayId === club.id;
                  const pending = fixture.id === nextFixture?.id;
                  return <li key={fixture.id} className={ownMatch ? styles.ownMatch : undefined}>
                    <div className={styles.playoffMatchMeta}><span>Supercopa de España</span><span>{pending ? "Próximo partido" : result ? "Finalizado" : "Pendiente"}</span></div>
                    <div className={styles.playoffScore}>
                      <span className={styles.playoffHome}>{homeTeam && <Crest club={homeTeam} className={styles.tableCrest} />}{homeTeam?.shortName ?? fixture.homeId}</span>
                      <strong aria-label={result ? `${homeTeam?.shortName ?? fixture.homeId} ${result.homeGoals}, ${awayTeam?.shortName ?? fixture.awayId} ${result.awayGoals}` : "Partido pendiente"}>{result ? `${result.homeGoals} — ${result.awayGoals}` : "—"}</strong>
                      <span className={styles.playoffAway}>{awayTeam?.shortName ?? fixture.awayId}{awayTeam && <Crest club={awayTeam} className={styles.tableCrest} />}</span>
                    </div>
                  </li>;
                })}</ul>
              </section>;
            })}
          </div> : <div className={styles.playoffRounds}>
            {(["semifinal", "final"] as const).map((stage) => {
              const fixtures = playoffFixtures.filter((fixture) => fixture.stage === stage);
              if (!fixtures.length) return null;
              return <section key={stage} aria-label={stage === "semifinal" ? "Semifinales" : "Finales"}>
                <h3>{stage === "semifinal" ? "Semifinales" : "Finales"}</h3>
                <ul className={styles.playoffMatches}>{fixtures.map((fixture) => {
                  const homeTeam = CLUBS_BY_ID.get(fixture.homeId);
                  const awayTeam = CLUBS_BY_ID.get(fixture.awayId);
                  const result = resultsById.get(fixture.id);
                  const ownMatch = fixture.homeId === club.id || fixture.awayId === club.id;
                  const pending = fixture.id === nextFixture?.id;
                  return <li key={fixture.id} className={ownMatch ? styles.ownMatch : undefined}>
                    <div className={styles.playoffMatchMeta}><span>{fixture.leg === 1 ? "Ida" : fixture.leg === 2 ? "Vuelta" : `Jornada ${fixture.round}`}</span><span>{pending ? "Próximo partido" : result ? "Finalizado" : "Pendiente"}</span></div>
                    <div className={styles.playoffScore}>
                      <span className={styles.playoffHome}>{homeTeam && <Crest club={homeTeam} className={styles.tableCrest} />}{homeTeam?.shortName ?? fixture.homeId}</span>
                      <strong aria-label={result ? `${homeTeam?.shortName ?? fixture.homeId} ${result.homeGoals}, ${awayTeam?.shortName ?? fixture.awayId} ${result.awayGoals}` : "Partido pendiente"}>{result ? `${result.homeGoals} — ${result.awayGoals}` : "—"}</strong>
                      <span className={styles.playoffAway}>{awayTeam?.shortName ?? fixture.awayId}{awayTeam && <Crest club={awayTeam} className={styles.tableCrest} />}</span>
                    </div>
                  </li>;
                })}</ul>
              </section>;
            })}
          </div>}
        </div>
      </dialog>
    </section>
  );
}
