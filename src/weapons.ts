export type WeaponId = "rifle" | "pistol" | "tt33";

export type WeaponSpec = {
  id: WeaponId;
  name: string;
  family: string;
  slot: "primary" | "secondary";
  damage: number;
  headMultiplier: number;
  magazine: number;
  reserve: number;
  rpm: number;
  reload: number;
  automatic: boolean;
  spread: number;
  pellets: number;
  range: number;
  recoil: number;
};

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  rifle: {
    id: "rifle", name: "M8 RIFLE", family: "ASSAULT RIFLE", slot: "primary",
    damage: 29, headMultiplier: 2, magazine: 30, reserve: 120, rpm: 780, reload: 1.65,
    automatic: true, spread: .005, pellets: 1, range: 100, recoil: .022,
  },
  pistol: {
    id: "pistol", name: "M8 PISTOL", family: "SIDEARM", slot: "secondary",
    damage: 31, headMultiplier: 1.9, magazine: 12, reserve: 60, rpm: 360, reload: 1.15,
    automatic: false, spread: .009, pellets: 1, range: 55, recoil: .03,
  },
  tt33: {
    id: "tt33", name: "TT-33", family: "7.62 MM SIDEARM", slot: "secondary",
    damage: 38, headMultiplier: 2, magazine: 8, reserve: 64, rpm: 330, reload: 4.666667,
    automatic: false, spread: .007, pellets: 1, range: 65, recoil: .028,
  },
};

export const WEAPON_LIST = Object.values(WEAPONS);
export const isWeaponId = (id: unknown): id is WeaponId => typeof id === "string" && Object.prototype.hasOwnProperty.call(WEAPONS, id);
export const weaponSpec = (id: WeaponId): WeaponSpec => WEAPONS[id];
