export const G_SIZE = 15;

const DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];

export function gomokuIndex(row: number, col: number): number {
  return row * G_SIZE + col;
}

export function gomokuLine(board: readonly number[], index: number, need = 5): number[] | null {
  const player = board[index];
  if (!player) return null;
  const row = Math.floor(index / G_SIZE);
  const col = index % G_SIZE;
  for (const [dr, dc] of DIRS) {
    const cells = [index];
    for (const sign of [-1, 1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && c >= 0 && r < G_SIZE && c < G_SIZE && board[gomokuIndex(r, c)] === player) {
        cells.push(gomokuIndex(r, c));
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (cells.length >= need) return cells;
  }
  return null;
}

function candidates(board: readonly number[]): number[] {
  const near = new Set<number>();
  let any = false;
  for (let index = 0; index < board.length; index += 1) {
    if (board[index] === 0) continue;
    any = true;
    const row = Math.floor(index / G_SIZE);
    const col = index % G_SIZE;
    for (let dr = -2; dr <= 2; dr += 1) {
      for (let dc = -2; dc <= 2; dc += 1) {
        const r = row + dr;
        const c = col + dc;
        if (r < 0 || c < 0 || r >= G_SIZE || c >= G_SIZE) continue;
        const next = gomokuIndex(r, c);
        if (board[next] === 0) near.add(next);
      }
    }
  }
  if (!any) return [gomokuIndex(7, 7)];
  return [...near];
}

function lineValue(count: number, openEnds: number, playerMine: boolean): number {
  const sign = playerMine ? 1 : -1;
  if (count >= 5) return sign * 100000;
  if (count === 4 && openEnds === 2) return sign * 20000;
  if (count === 4 && openEnds === 1) return sign * 4000;
  if (count === 3 && openEnds === 2) return sign * 1500;
  if (count === 3 && openEnds === 1) return sign * 200;
  if (count === 2 && openEnds === 2) return sign * 80;
  if (count === 2 && openEnds === 1) return sign * 12;
  return 0;
}

function evaluate(board: readonly number[], me: number): number {
  const opp = me === 1 ? 2 : 1;
  let score = 0;
  for (const [dr, dc] of DIRS) {
    for (let row = 0; row < G_SIZE; row += 1) {
      for (let col = 0; col < G_SIZE; col += 1) {
        for (const player of [me, opp]) {
          let count = 0;
          let blocked = false;
          for (let step = 0; step < 5; step += 1) {
            const r = row + dr * step;
            const c = col + dc * step;
            if (r < 0 || c < 0 || r >= G_SIZE || c >= G_SIZE) {
              blocked = true;
              break;
            }
            const cell = board[gomokuIndex(r, c)];
            if (cell === player) count += 1;
            else if (cell !== 0) {
              blocked = true;
              break;
            }
          }
          if (!blocked && count > 0) score += lineValue(count, 2, player === me) / 5;
        }
      }
    }
  }
  return score;
}

export function aiGomoku(board: readonly number[], player: number, need = 5): number {
  const spots = candidates(board);
  const opp = player === 1 ? 2 : 1;
  for (const index of spots) {
    const trial = board.slice();
    trial[index] = player;
    if (gomokuLine(trial, index, need)) return index;
  }
  const blocks = spots.filter((index) => {
    const trial = board.slice();
    trial[index] = opp;
    return gomokuLine(trial, index, need) !== null;
  });
  if (blocks.length > 0) return blocks[0] ?? spots[0] ?? gomokuIndex(7, 7);
  const ranked = spots
    .map((index) => {
      const trial = board.slice();
      trial[index] = player;
      return { index, score: evaluate(trial, player) };
    })
    .sort((left, right) => right.score - left.score)
    .slice(0, 10);
  let best = ranked[0]?.index ?? spots[0] ?? gomokuIndex(7, 7);
  let bestScore = -Infinity;
  for (const candidate of ranked) {
    const after = board.slice();
    after[candidate.index] = player;
    if (gomokuLine(after, candidate.index, need)) return candidate.index;
    const replies = candidates(after)
      .map((index) => {
        const reply = after.slice();
        reply[index] = opp;
        return evaluate(reply, player);
      })
      .sort((left, right) => left - right);
    const worst = replies[0] ?? evaluate(after, player);
    if (worst > bestScore) {
      bestScore = worst;
      best = candidate.index;
    }
  }
  return best;
}
