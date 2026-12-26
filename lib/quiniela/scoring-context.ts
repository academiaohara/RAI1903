import { RAI_TEAM_ID } from "@/data/mock";
import type { InlineOverridesMap } from "@/lib/cms/inline-overrides";
import { getCmsRivalSquad } from "@/lib/cms/rival-squads-bundle";
import type { SeasonBundlesMap } from "@/lib/cms/season-bundles";
import { getSquadBundle } from "@/lib/cms/season-bundles";
import { buildMatchDetail } from "@/lib/match-detail";
import { buildSquadFromImport } from "@/lib/rival-squad-imports";
import { readMatchGoalsOverride } from "@/lib/match-goals";
import { isFeaturedTeamMatch } from "@/lib/quiniela";
import type { Match, Matchday, MatchEvent } from "@/types";
import type { MatchGoalEntry } from "@/types/match-goals";
import type { SquadPlayer } from "@/types/squad";

export type QuinielaScoringContext = {
  supportedTeamId: string;
  squadByTeamId: Map<string, SquadPlayer[]>;
  goalsByMatchId: Map<string, MatchGoalEntry[]>;
  eventsByMatchId: Map<string, MatchEvent[]>;
};

export type QuinielaRankingScoringResources = {
  bundles: SeasonBundlesMap;
  matchdays: Matchday[];
  getOverride?: (key: string) => unknown;
};

export function createInlineOverridesReader(
  overrides: InlineOverridesMap,
): (key: string) => unknown {
  return (key) => overrides[key];
}

function resolveTeamSquad(
  bundles: SeasonBundlesMap,
  teamId: string,
  teamName: string,
): SquadPlayer[] {
  if (teamId === RAI_TEAM_ID) {
    return getSquadBundle(bundles, "masculino")?.players ?? [];
  }

  const cms = getCmsRivalSquad(bundles, "masculino", teamId);
  if (!cms) return [];

  return buildSquadFromImport(
    {
      id: teamId,
      name: teamName,
      shortName: teamName,
      city: "",
      stadium: "",
      coach: "",
      founded: 0,
      crestInitials: teamName.slice(0, 3).toUpperCase(),
      colors: [],
      position: 0,
      form: [],
      stats: {
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0,
      },
    },
    cms,
  );
}

export function buildQuinielaScoringContext(
  bundles: SeasonBundlesMap,
  matchdays: Matchday[],
  supportedTeamId: string | undefined = RAI_TEAM_ID,
  getOverride?: (key: string) => unknown,
): QuinielaScoringContext {
  const teamId = supportedTeamId || RAI_TEAM_ID;
  const squadByTeamId = new Map<string, SquadPlayer[]>();
  const goalsByMatchId = new Map<string, MatchGoalEntry[]>();
  const eventsByMatchId = new Map<string, MatchEvent[]>();

  for (const matchday of matchdays) {
    for (const match of matchday.matches) {
      if (!isFeaturedTeamMatch(match, teamId)) continue;

      if (!squadByTeamId.has(teamId)) {
        const teamName =
          match.homeTeamId === teamId ? match.homeTeam : match.awayTeam;
        squadByTeamId.set(teamId, resolveTeamSquad(bundles, teamId, teamName));
      }

      if (teamId === RAI_TEAM_ID) {
        const overrideEvents = getOverride?.(`match:${match.id}:events`);
        const events = Array.isArray(overrideEvents)
          ? (overrideEvents as MatchEvent[])
          : buildMatchDetail(match, "masculino").events;
        if (events.length > 0) {
          eventsByMatchId.set(match.id, events);
        }
      }

      if (getOverride) {
        const payload = readMatchGoalsOverride(getOverride, "masculino", match.id);
        if (payload?.goals.length) {
          goalsByMatchId.set(match.id, payload.goals);
        }
      }
    }
  }

  if (!squadByTeamId.has(teamId)) {
    squadByTeamId.set(teamId, resolveTeamSquad(bundles, teamId, "Equipo"));
  }

  return { supportedTeamId: teamId, squadByTeamId, goalsByMatchId, eventsByMatchId };
}

export function scoringOptionsForMatch(context: QuinielaScoringContext, match: Match) {
  if (!isFeaturedTeamMatch(match, context.supportedTeamId)) return undefined;
  return {
    events: context.eventsByMatchId.get(match.id),
    goals: context.goalsByMatchId.get(match.id),
    squad: context.squadByTeamId.get(context.supportedTeamId) ?? [],
    supportedTeamId: context.supportedTeamId,
  };
}

export function getSupportedTeamSquad(context: QuinielaScoringContext): SquadPlayer[] {
  return context.squadByTeamId.get(context.supportedTeamId) ?? [];
}

export function resolveQuinielaScoringContextForTeam(
  resources: QuinielaRankingScoringResources,
  supportedTeamId: string,
  cache: Map<string, QuinielaScoringContext>,
): QuinielaScoringContext {
  const cached = cache.get(supportedTeamId);
  if (cached) return cached;

  const context = buildQuinielaScoringContext(
    resources.bundles,
    resources.matchdays,
    supportedTeamId,
    resources.getOverride,
  );
  cache.set(supportedTeamId, context);
  return context;
}
