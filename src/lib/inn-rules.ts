export const startingPetals=300;
export const gambleWinChance=0.30;
export const gamblePayoutMultiplier=2;
export const gambleMinStake=10;
export const gambleMaxStake=1000;
export const gambleWins=(roll:number)=>roll>=0&&roll<gambleWinChance;
export const gambleGoldDelta=(stake:number,win:boolean)=>win?stake:-stake;
export const catacombFightCooldownSeconds=30*60;
export const dungeonRegions=['Cathedral Road','Burial Vaults','The Forsaken','Blackwood Depths','The Crimson Court','The Elder Abyss','The Veiled Court','Ashen Dominion','The Hollow Parish','The Drowned Crypts','The Rotting March','Dawn’s Edge'];
