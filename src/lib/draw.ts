export type DrawParticipant = {
  id: string;
};

export type DrawExclusion = {
  giverId: string;
  blockedId: string;
};

export type DrawAssignment = {
  giverId: string;
  receiverId: string;
};

export type DrawResult =
  | { ok: true; assignments: DrawAssignment[] }
  | { ok: false; error: string };

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateDraw(
  participants: DrawParticipant[],
  exclusions: DrawExclusion[],
): DrawResult {
  const ids = participants.map((p) => p.id);
  const uniqueIds = new Set(ids);

  if (ids.length < 2) {
    return { ok: false, error: "At least 2 participants are required." };
  }
  if (uniqueIds.size !== ids.length) {
    return { ok: false, error: "Participant IDs must be unique." };
  }

  const blocked = new Map<string, Set<string>>();
  for (const id of ids) {
    blocked.set(id, new Set([id]));
  }

  for (const ex of exclusions) {
    if (!uniqueIds.has(ex.giverId) || !uniqueIds.has(ex.blockedId)) continue;
    if (ex.giverId === ex.blockedId) continue;
    blocked.get(ex.giverId)?.add(ex.blockedId);
  }

  for (const id of ids) {
    const blockedCount = blocked.get(id)?.size ?? 0;
    if (blockedCount >= ids.length) {
      return {
        ok: false,
        error: "No valid draw possible with the current exclusions.",
      };
    }
  }

  const used = new Set<string>();
  const result = new Map<string, string>();

  function candidatesFor(giverId: string): string[] {
    const blockedSet = blocked.get(giverId) ?? new Set<string>();
    return ids.filter((id) => !used.has(id) && !blockedSet.has(id));
  }

  function backtrack(): boolean {
    if (result.size === ids.length) return true;

    const unassigned = ids.filter((id) => !result.has(id));
    let giver = unassigned[0];
    let minCandidates = Number.POSITIVE_INFINITY;

    for (const id of shuffle(unassigned)) {
      const count = candidatesFor(id).length;
      if (count < minCandidates) {
        minCandidates = count;
        giver = id;
        if (count === 0) break;
      }
    }

    const candidates = shuffle(candidatesFor(giver));
    if (candidates.length === 0) return false;

    for (const receiver of candidates) {
      result.set(giver, receiver);
      used.add(receiver);
      if (backtrack()) return true;
      used.delete(receiver);
      result.delete(giver);
    }

    return false;
  }

  const ok = backtrack();
  if (!ok) {
    return {
      ok: false,
      error: "No valid draw possible with the current exclusions.",
    };
  }

  return {
    ok: true,
    assignments: ids.map((giverId) => ({
      giverId,
      receiverId: result.get(giverId)!,
    })),
  };
}
