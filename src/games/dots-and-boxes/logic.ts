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

function span(state: Dots): number {
  return state.owner.length;
}

export function initialDots(size = 4): Dots {
  return {
    h: Array.from({ length: size + 1 }, () => Array<boolean>(size).fill(false)),
    v: Array.from({ length: size }, () => Array<boolean>(size + 1).fill(false)),
    owner: Array.from({ length: size }, () => Array<number>(size).fill(0)),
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
  const size = span(state);
  const edges: Edge[] = [];
  for (let row = 0; row <= size; row += 1) for (let col = 0; col < size; col += 1) edges.push({ axis: 'h', row, col });
  for (let row = 0; row < size; row += 1) for (let col = 0; col <= size; col += 1) edges.push({ axis: 'v', row, col });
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

function boxesTouched(state: Dots, edge: Edge): Array<[number, number]> {
  const size = span(state);
  if (edge.axis === 'h') {
    const boxes: Array<[number, number]> = [];
    if (edge.row > 0) boxes.push([edge.row - 1, edge.col]);
    if (edge.row < size) boxes.push([edge.row, edge.col]);
    return boxes;
  }
  const boxes: Array<[number, number]> = [];
  if (edge.col > 0) boxes.push([edge.row, edge.col - 1]);
  if (edge.col < size) boxes.push([edge.row, edge.col]);
  return boxes;
}

function edgePoints(edge: Edge): Array<[number, number]> {
  if (edge.axis === 'h') return [[edge.row, edge.col], [edge.row, edge.col + 1]];
  return [[edge.row, edge.col], [edge.row + 1, edge.col]];
}

function sharesVertex(left: Edge, right: Edge): boolean {
  const points = edgePoints(left);
  return edgePoints(right).some(([row, col]) => points.some(([otherRow, otherCol]) => row === otherRow && col === otherCol));
}

export function festivalEdge(state: Dots, edge: Edge): Edge | null {
  const open = allEdges(state).filter((item) => !(item.axis === edge.axis && item.row === edge.row && item.col === edge.col) && sharesVertex(edge, item));
  return open.find((item) => completesNow(state, item)) ?? open[0] ?? null;
}

function claim(state: Dots, edge: Edge): number {
  if (edge.axis === 'h') state.h[edge.row]![edge.col] = true;
  else state.v[edge.row]![edge.col] = true;
  let scored = 0;
  for (const [row, col] of boxesTouched(state, edge)) {
    if (state.owner[row]?.[col] === 0 && boxSides(state, row, col) === 4) {
      state.owner[row]![col] = state.turn;
      scored += 1;
    }
  }
  state.scores[state.turn - 1] += scored;
  return scored;
}

export function drawEdge(state: Dots, edge: Edge, festival = false): Dots | null {
  if (state.over || !edgeOpen(state, edge)) return null;
  const next = clone(state);
  let scored = claim(next, edge);
  if (festival && scored > 0) {
    const bonus = festivalEdge(next, edge);
    if (bonus) scored += claim(next, bonus);
  }
  if (allEdges(next).length === 0) next.over = true;
  else if (scored === 0) next.turn = next.turn === 1 ? 2 : 1;
  return next;
}

export function completesNow(state: Dots, edge: Edge): boolean {
  return boxesTouched(state, edge).some(([row, col]) => boxSides(state, row, col) === 3);
}

function chainGain(state: Dots, edge: Edge, festival = false): number {
  const next = drawEdge(state, edge, festival);
  if (!next) return 99;
  const opponent = state.turn === 1 ? 2 : 1;
  let sim = next;
  for (let guard = 0; guard < 40; guard += 1) {
    if (sim.turn !== opponent) break;
    const finish = allEdges(sim).filter((item) => completesNow(sim, item));
    const take = finish[0];
    if (!take) break;
    const after = drawEdge(sim, take, festival);
    if (!after) break;
    sim = after;
  }
  return sim.scores[opponent - 1] - state.scores[opponent - 1];
}

export function aiEdge(state: Dots, festival = false): Edge {
  const open = allEdges(state);
  const finishers = open.filter((edge) => completesNow(state, edge));
  if (finishers.length > 0) {
    finishers.sort((left, right) => chainGain(state, left, festival) - chainGain(state, right, festival));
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
    const gain = chainGain(state, edge, festival);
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
