export interface Voyage {
  ship: boolean;
  captain: boolean;
  crew: boolean;
  cargo: number;
  locked: number[];
}

export function voyageOf(dice: readonly number[]): Voyage {
  const free = dice.map((value, index) => ({ value, index }));
  const take = (face: number): number | false => {
    const found = free.findIndex((die) => die.value === face);
    if (found < 0) return false;
    const index = free[found]!.index;
    free.splice(found, 1);
    return index;
  };
  const ship = take(6);
  const captain = ship !== false ? take(5) : false;
  const crew = captain !== false ? take(4) : false;
  const locked = [ship, captain, crew].filter((index): index is number => index !== false);
  const cargo = crew !== false ? free.reduce((sum, die) => sum + die.value, 0) : 0;
  return { ship: ship !== false, captain: captain !== false, crew: crew !== false, cargo, locked };
}

export function cargoScore(voyage: Voyage, festival = false): number {
  return festival && voyage.crew ? voyage.cargo * 2 : voyage.cargo;
}

export function shouldRerollCargo(voyage: Voyage, rollsLeft: number): boolean {
  if (rollsLeft <= 0) return false;
  if (!voyage.crew) return true;
  return voyage.cargo < 8;
}
