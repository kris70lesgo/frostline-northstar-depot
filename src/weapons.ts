export type WeaponId = "rifle" | "pistol" | "ak" | "assault" | "smg" | "psxPistol" | "revolver" | "shotgun";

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
  ak: {
    id: "ak", name: "PSX AK", family: "ASSAULT RIFLE", slot: "primary",
    damage: 36, headMultiplier: 2, magazine: 30, reserve: 120, rpm: 600, reload: 2.1,
    automatic: true, spread: .008, pellets: 1, range: 100, recoil: .034,
  },
  assault: {
    id: "assault", name: "PSX AR", family: "ASSAULT RIFLE", slot: "primary",
    damage: 27, headMultiplier: 2, magazine: 30, reserve: 120, rpm: 750, reload: 1.8,
    automatic: true, spread: .0045, pellets: 1, range: 100, recoil: .021,
  },
  smg: {
    id: "smg", name: "PSX MP", family: "SUBMACHINE GUN", slot: "primary",
    damage: 21, headMultiplier: 1.7, magazine: 32, reserve: 128, rpm: 900, reload: 1.5,
    automatic: true, spread: .012, pellets: 1, range: 50, recoil: .017,
  },
  shotgun: {
    id: "shotgun", name: "PSX SHOTGUN", family: "SHOTGUN", slot: "primary",
    damage: 14, headMultiplier: 1.25, magazine: 6, reserve: 48, rpm: 80, reload: 2.6,
    automatic: false, spread: .055, pellets: 8, range: 35, recoil: .075,
  },
  psxPistol: {
    id: "psxPistol", name: "PSX PISTOL", family: "SIDEARM", slot: "secondary",
    damage: 28, headMultiplier: 1.9, magazine: 15, reserve: 90, rpm: 400, reload: 1.25,
    automatic: false, spread: .009, pellets: 1, range: 55, recoil: .026,
  },
  revolver: {
    id: "revolver", name: "PSX REVOLVER", family: "REVOLVER", slot: "secondary",
    damage: 60, headMultiplier: 1.8, magazine: 6, reserve: 48, rpm: 180, reload: 2.2,
    automatic: false, spread: .006, pellets: 1, range: 75, recoil: .055,
  },
};

export const WEAPON_LIST = Object.values(WEAPONS);
export const isWeaponId = (id: unknown): id is WeaponId => typeof id === "string" && Object.prototype.hasOwnProperty.call(WEAPONS, id);
export const weaponSpec = (id: WeaponId): WeaponSpec => WEAPONS[id];
