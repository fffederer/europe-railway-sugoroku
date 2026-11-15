import { neighborsOf, type Board } from './types';

export type BoardProblem = {
  code:
    | 'duplicateSquareId'
    | 'unknownStartStation'
    | 'startIsNotStation'
    | 'unknownSquareInLink'
    | 'selfLink'
    | 'duplicateLink'
    | 'unreachableSquare'
    | 'missingStationName'
    | 'coordinateOutOfRange';
  /** 問題のあるマスの ID、または路線の両端("a-b")。 */
  subject: string;
};

/** 盤面の整合性を検証し、見つかった問題をすべて返す。問題がなければ空。 */
export function validateBoard(board: Board): BoardProblem[] {
  const problems: BoardProblem[] = [];
  const ids = new Set<string>();

  for (const square of board.squares) {
    if (ids.has(square.id)) problems.push({ code: 'duplicateSquareId', subject: square.id });
    ids.add(square.id);
    if (square.kind === 'station' && (square.nameKana === '' || square.nameEn === '')) {
      problems.push({ code: 'missingStationName', subject: square.id });
    }
    const inRange =
      Number.isFinite(square.lat) &&
      Number.isFinite(square.lon) &&
      Math.abs(square.lat) <= 90 &&
      Math.abs(square.lon) <= 180;
    if (!inRange) problems.push({ code: 'coordinateOutOfRange', subject: square.id });
  }

  const seenLinks = new Set<string>();
  for (const { a, b } of board.links) {
    const subject = `${a}-${b}`;
    if (!ids.has(a) || !ids.has(b)) {
      problems.push({ code: 'unknownSquareInLink', subject });
      continue;
    }
    if (a === b) {
      problems.push({ code: 'selfLink', subject });
      continue;
    }
    const key = a < b ? `${a}\n${b}` : `${b}\n${a}`;
    if (seenLinks.has(key)) problems.push({ code: 'duplicateLink', subject });
    seenLinks.add(key);
  }

  const start = board.squares.find((s) => s.id === board.startStationId);
  if (!start) {
    problems.push({ code: 'unknownStartStation', subject: board.startStationId });
    return problems;
  }
  if (start.kind !== 'station') {
    problems.push({ code: 'startIsNotStation', subject: start.id });
  }

  const reached = new Set<string>([start.id]);
  const queue = [start.id];
  for (let id = queue.pop(); id !== undefined; id = queue.pop()) {
    for (const next of neighborsOf(board, id)) {
      if (ids.has(next) && !reached.has(next)) {
        reached.add(next);
        queue.push(next);
      }
    }
  }
  for (const id of ids) {
    if (!reached.has(id)) problems.push({ code: 'unreachableSquare', subject: id });
  }

  return problems;
}
