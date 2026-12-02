export interface Edge {
  axis: 'h' | 'v';
  row: number;
  col: number;
}

export interface Dots {
  h: boolean[][];
  v: boolean[][];
  owner: number[][];
  turn: 1 | 2;
  scores: [number, number];
  over: boolean;
}

const BOX = 4;

export function initialDots(): Dots {
  return {
    h: Array.from({ length: BOX + 1 }, () => Array<boolean>(BOX).fill(false)),
    v: Array.from({ length: BOX }, () => Array<boolean>(BOX + 1).fill(false)),
    owner: Array.from({ length: BOX }, () => Array<number>(BOX).fill(0)),
    turn: 1,
    scores: [0, 0],
    over: false,
  };
}

function clone(state: Dots): Dots {
  return {
    h: state.h.map((row) => row.slice()),
    v: state.v.map((row) => row.slice()),
    owner: state.owner.map((row) => row.slice()),
    turn: state.turn,
    scores: [...state.scores],
    over: state.over,
  };
}

export function edgeOpen(state: Dots, edge: Edge): boolean {
  return edge.axis === 'h' ? state.h[edge.row]?.[edge.col] === false : state.v[edge.row]?.[edge.col] === false;
}

export function allEdges(state: Dots): Edge[] {
  const edges: Edge[] = [];
  for (let row = 0; row <= BOX; row += 1) for (let col = 0; col < BOX; col += 1) edges.push({ axis: 'h', row, col });
  for (let row = 0; row < BOX; row += 1) for (let col = 0; col <= BOX; col += 1) edges.push({ axis: 'v', row, col });
  return edges.filter((edge) => edgeOpen(state, edge));
}

function boxSides(state: Dots, row: number, col: number): number {
  let sides = 0;
  if (state.h[row]?.[col]) sides += 1;
  if (state.h[row + 1]?.[col]) sides += 1;
  if (state.v[row]?.[col]) sides += 1;
  if (state.v[row]?.[col + 1]) sides += 1;
  return sides;
}

function boxesTouched(edge: Edge): Array<[number, number]> {
  if (edge.axis === 'h') {
    const boxes: Array<[number, number]> = [];
    if (edge.row > 0) boxes.push([edge.row - 1, edge.col]);
    if (edge.row < BOX) boxes.push([edge.row, edge.col]);
    return boxes;
  }
  const boxes: Array<[number, number]> = [];
  if (edge.col > 0) boxes.push([edge.row, edge.col - 1]);
  if (edge.col < BOX) boxes.push([edge.row, edge.col]);
  return boxes;
}

export function drawEdge(state: Dots, edge: Edge): Dots | null {
  if (state.over || !edgeOpen(state, edge)) return null;
  const next = clone(state);
  if (edge.axis === 'h') next.h[edge.row]![edge.col] = true;
  else next.v[edge.row]![edge.col] = true;
  let scored = 0;
  for (const [row, col] of boxesTouched(edge)) {
    if (next.owner[row]?.[col] === 0 && boxSides(next, row, col) === 4) {
      next.owner[row]![col] = next.turn;
      scored += 1;
    }
  }
  next.scores[next.turn - 1] += scored;
  if (allEdges(next).length === 0) next.over = true;
  else if (scored === 0) next.turn = next.turn === 1 ? 2 : 1;
  return next;
}

export function completesNow(state: Dots, edge: Edge): boolean {
  return boxesTouched(edge).some(([row, col]) => boxSides(state, row, col) === 3);
}

function chainGain(state: Dots, edge: Edge): number {
  const next = drawEdge(state, edge);
  if (!next) return 99;
  const opponent = state.turn === 1 ? 2 : 1;
  let sim = next;
  for (let guard = 0; guard < 40; guard += 1) {
    if (sim.turn !== opponent) break;
    const finish = allEdges(sim).filter((item) => completesNow(sim, item));
    const take = finish[0];
    if (!take) break;
    const after = drawEdge(sim, take);
    if (!after) break;
    sim = after;
  }
  return sim.scores[opponent - 1] - state.scores[opponent - 1];
}

export function aiEdge(state: Dots): Edge {
  const open = allEdges(state);
  const finishers = open.filter((edge) => completesNow(state, edge));
  if (finishers.length > 0) {
    finishers.sort((left, right) => chainGain(state, left) - chainGain(state, right));
    return finishers[0] ?? open[0]!;
  }
  const safe = open.filter((edge) => {
    const next = drawEdge(state, edge);
    if (!next) return false;
    return !allEdges(next).some((item) => completesNow(next, item));
  });
  if (safe.length > 0) return safe[0]!;
  let best = open[0]!;
  let least = Infinity;
  for (const edge of open) {
    const gain = chainGain(state, edge);
    if (gain < least) {
      least = gain;
      best = edge;
    }
  }
  return best;
}

export function dotsWinner(state: Dots): 0 | 1 | 2 {
  if (!state.over) return 0;
  if (state.scores[0] === state.scores[1]) return 0;
  return state.scores[0] > state.scores[1] ? 1 : 2;
}
