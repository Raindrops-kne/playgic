import { onRuleset, readRuleset } from '../shared/ruleset';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { columnClues, festivalMirror, matchesPattern, NONOGRAMS, rowClues, type Nonogram } from './logic';

type Mark = 'empty' | 'fill' | 'cross';

export function mount(root: HTMLElement): void {
  const life = session();
  let stop = () => {};
  let stage = 0;
  const restart = () => {
    stop();
    hideResult();
    stage = 0;
    stop = play(life.start());
  };
  onRuleset(() => restart());
  restart();

  function play(token: number): () => void {
    const alive = () => life.alive(token);
    let puzzle: Nonogram = NONOGRAMS[0]!;
    let marks: Mark[] = [];
    let tool: 'fill' | 'cross' = 'fill';
    let cleared = 0;
    let noted = false;
    const festival = readRuleset() === 'variant';
    const status = el('p', 'status-line');
    const board = el('div', 'nono');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, board, actions);

    const load = () => {
      puzzle = NONOGRAMS[stage] ?? NONOGRAMS[0]!;
      marks = Array.from({ length: puzzle.rows.join('').length }, () => 'empty');
    };

    const paint = () => {
      const width = puzzle.rows[0]?.length ?? 5;
      const rows = rowClues(puzzle);
      const cols = columnClues(puzzle);
      status.textContent = `${puzzle.title}　${stage + 1} / ${NONOGRAMS.length}　クリア ${cleared}${festival ? '　変則' : ''}`;
      board.replaceChildren();
      board.style.setProperty('--n', String(width));
      const colHead = el('div', 'nono-cols');
      cols.forEach((clue, index) => {
        const filled = columnBits(index, width);
        const node = el('span', lineDone(filled, clue) ? 'clue done' : 'clue', clue.join(' '));
        colHead.append(node);
      });
      const body = el('div', 'nono-body');
      puzzle.rows.forEach((_, row) => {
        const bits = marks.slice(row * width, row * width + width).map((mark) => mark === 'fill');
        body.append(el('span', lineDone(bits, rows[row] ?? [0]) ? 'clue done' : 'clue', (rows[row] ?? [0]).join(' ')));
        for (let col = 0; col < width; col += 1) {
          const index = row * width + col;
          const cell = document.createElement('button');
          cell.type = 'button';
          cell.className = 'sq';
          const mark = marks[index];
          if (mark === 'fill') cell.classList.add('fill');
          if (mark === 'cross') {
            cell.classList.add('mark');
            cell.textContent = '×';
          }
          cell.addEventListener('click', () => toggle(index));
          body.append(cell);
        }
      });
      board.append(colHead, body);
      actions.replaceChildren(
        button(tool === 'fill' ? '塗る' : '印', 'btn primary', () => {
          tool = tool === 'fill' ? 'cross' : 'fill';
          paint();
        }),
        button('最初から', 'btn', restart),
      );
    };

    const columnBits = (col: number, width: number) => {
      const bits: boolean[] = [];
      for (let row = 0; row < puzzle.rows.length; row += 1) bits.push(marks[row * width + col] === 'fill');
      return bits;
    };

    const toggle = (index: number) => {
      if (!alive()) return;
      const current = marks[index] ?? 'empty';
      if (tool === 'fill') marks[index] = current === 'fill' ? 'empty' : 'fill';
      else marks[index] = current === 'cross' ? 'empty' : 'cross';
      if (festival) marks = festivalMirror(marks, puzzle);
      const filled = marks.map((mark) => mark === 'fill');
      if (matchesPattern(filled, puzzle)) {
        cleared += 1;
        if (!noted) {
          noted = true;
          saveResult({ win: cleared === NONOGRAMS.length, score: cleared, goal: 'high' });
        } else saveResult({ win: cleared === NONOGRAMS.length, score: cleared, goal: 'high' });
        if (stage + 1 >= NONOGRAMS.length) {
          paint();
          showResult({ heading: '全問完成', detail: `${cleared}問`, onAgain: restart });
          return;
        }
        stage += 1;
        load();
      }
      paint();
    };

    load();
    paint();
    refreshRecord();
    return () => {};
  }
}

function lineDone(bits: boolean[], clues: number[]): boolean {
  const runs: number[] = [];
  let run = 0;
  for (const bit of bits) {
    if (bit) run += 1;
    else if (run) {
      runs.push(run);
      run = 0;
    }
  }
  if (run) runs.push(run);
  const actual = runs.length > 0 ? runs : [0];
  return actual.length === clues.length && actual.every((value, index) => value === clues[index]);
}
