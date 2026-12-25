# DAWN PATH

## Complete the game (25 December 2026)
- [x] Every battle fights itself, with no move buttons (user, 25 December); contract and Catacomb battles also begin by themselves on arrival; only Skip stays.
- [x] World map enemies, camps, mines and lairs are real fights blow by blow; a battle survives a reload.
- [x] The Dawn Path story, Talents, Blood Oaths, weekly Blood Titan, the Anvil, 30 boss relics.
- [x] Gems and enchanting made worth their price; any three odd gems can be melded.
- [x] New screens played on a phone and a computer screen with a temporary test player.
- [ ] VIP packs, Hearts, Petals and Gold packs stay price lists until payments are set up (waits on the user).
- [ ] Real Instagram follow checks wait on an Instagram developer app (user).

- [x] Polish Settings with a gothic header, clearer section introductions, framed controls, a scrollable content area and a persistent Done button. No tests or browser checks, as requested.

- [x] Small settings conveniences: one-tap mute, environmental mute/restore, sound and display resets, and Escape to close Settings. No tests or browser checks requested.

- [x] Separate Fire, Wind, Cave drips and Rain controls in Settings; add courtyard and cathedral rain and layered room effects. Automatic compilation checked; no tests or playback checks, as requested.

- [x] (removed again on 18 December 2026 at the user's request) Add DAWN PATH companions to the Stable: discover and feed four pets, send them on the endless Pet Trail, and keep every reward authoritative. Stable journeys and companion selection are connected; automatic build passed. No gameplay tests, as requested.

- [x] Remake the Inn with new wide and phone paintings, clearer in-room activities and crimson gothic panels; rewards unchanged. Automatic build passed; no game opening or gameplay tests, as requested.

- [x] Character creation rebuilt (bloodline · hero · class with full kit and painted class emblems), a new hero's opening with the Hooded One in the dark forest, one new talent per class in contract and Catacomb fights, and weekends paying double Gold and Experience with reminders. Not opened in the game, as asked. 

- [ ] Deliver the approved downloadable 16:9, six-second Castle teaser (480p, four seconds of generated motion then a two-second logo/website hold). Generation was refused for insufficient credits (about 1.65 credits required); no video was rendered. Awaiting available generation credits and permission to retry.

- [x] Castle recreated as a yard painted from above (EmberFall style): eleven buildings as named places on the painting, dragged like a map, smaller on phones. Looked at on a test page at computer and phone size; not opened as a signed-in player.

- [x] 32 more pieces of gear (292 in all, every one sold and droppable), raids fought with chosen soldiers (at least one), health draining live in battle, tighter phone layouts for the Castle and raid cards. Not opened in the game.
- [x] Gameplay balance review: enemies, classes, attribute training, gear rarity, potions, enchanting and gems retuned against simulated fights from level 1 to 400.

- [x] Winter update: Christmas theme (13 Dec 2026–17 Jan 2027, then 23 Dec–23 Jan yearly), five attributes, Gold/Experience-leaning contracts, weekend bonus now paid by the game, race strengths and weaknesses, Blood Farm, Trader, Walls, Barracks with vampire and werewolf soldiers, raid chance in percent, longer build times, map chests, gold mines and Dread Lords, Catacombs to stage 100, 32 new pieces of gear, blood battle bars, gathering sounds, "Choose your destiny" picture removed. Not opened in the game, as asked; new Castle building positions are placed by estimate.

- [x] World map enemies (20 hunts a day, Gold, Wood, Stone and gear drops), six more painted lands, instant opening; not opened in the game, as asked.

- [x] Add eight further landmark stories, bringing map exploration to 32 varieties with existing artwork.

- [x] Expand world-map exploration to 24 named landmark stories using the existing eight illustrations; no raid or reward changes.

- [x] Add a generated World Map emblem, eight illustrated landmark types, lore, device-local discovery notes and a nearby-landmark journal; raid rewards unchanged, no tests requested.

- [x] World map regions: six painted lands with generated names replace the repeating map tile; the region layer was checked on a test page, the signed-in map itself was not opened. Regions do not change raid rewards.
- [ ] Still open: world chat remake; Inn phone artwork.

- [x] Castle world map rebuilt as a scrolling realm: every castle holds its own cell of a grid that grows with the realm, the map opens centred on your own castle, and the land drags or scrolls under the pointer. The game still sends the eight nearest rivals; showing more needs the target query in `dawn_raid` changed through Lovable.

- [x] Inn repainted with the supplied vampire hall (wide and upright paintings) and the innkeeper's two recorded lines; the painted innkeeper, toilet door and Bone Dealer keep their hotspots.

- [x] Castle world map: three raids a day on other players' castles for Gold, Wood and Stone (`dawn_raid`, `raid-map.tsx`).

- [x] Add the weekend event (Blood Moon Weekend): +15% XP and Gold and Heart drops from Saturday 00:00 to Monday 00:00 UTC, announced above every location and mirrored in the Inn contract and Catacomb reward previews. The matching change to the database reward functions (`dawn_combat`, the hunt branch of `dawn_expand`, `dawn_arena`, `dawn_heart_drop`) still has to be applied through Lovable; until then the database pays the base amounts. Checked with 146 passing tests; the banner sits behind sign-in, so it was not looked at in the running game.

- [x] Add a generated blood-fang icon for browser tabs and phone/desktop installation.

- [x] Shops sell Rare and Epic gear only from level 30 (user's choice); Castle repainted as a walled bailey with gatehouse, wide and upright paintings. Not looked at in the running game, at the user's request.

- [x] Inventory rebuilt as the armoury chest; shop gear always at the player's level; monthly daily board; twelve new enemies (36) and generated endless Inn contracts; NPC voices at most once per ten minutes each. Checked with a temporary test player on desktop, wide and phone screens.

- [x] Inn repainted (Innkeeper behind the bar, guest tables, toilet at the end of the walkway), Wheel of Fate moved to the menu, Blood bar only in the Inn, Astrion intro, repainted shops and rooms with speaking shop keepers. Not looked at in the running game, at the user's request.

- [x] Rebuild the Inn as a painted hall with living figures (Innkeeper, Bone Dealer, Doctor Mortifex, toilet door), animated and voiced.
- [x] Add the Wheel of Fate (one free spin a day, then 10 Petals, ten a day) with saved, retry-safe prizes.
- [x] Add Castle mode: seven buildings, Wood and Stone gathering and production, timed construction; verified building, gathering and finishing with a temporary test player on desktop, narrow and phone frames.
- [ ] Castle next steps (not started): more buildings.

- [x] Correct the supplied Inn, both icons and all four voices to use their owning media host rather than the game-relative missing paths.

- [x] Replace the Inn with the supplied seated-werewolf scene on desktop and phone, keeping the vampire Innkeeper.
- [x] Add small realistic gothic toilet and Coinkeeper interaction icons without changing gambling or guarding rules.
- [x] Add four distinct recorded NPC phrases on a ten-minute room schedule, respecting sound settings and cancelling on room changes.
- [x] Save the focused update directly to the existing GitHub main branch; live signed-in gameplay remains unverified in this separate blank project.

- [x] Generate and apply a completely new inventory design, preserving passive/point icons and behavior.
- [x] Set backpack capacity to ten across saved game actions and previews, preserving existing items.
- [x] Verify inventory interactions and desktop/phone containment; saved training, ten slots, no runtime errors, and 24 passing tests.

- [x] Add the Hall of Blood deeds ledger with fifteen title-awarding deeds, a worn title above the hero name, and a twenty-four creature bestiary with field notes in the Abyss; verified the panels with fixture data and 52 passing tests.
- [x] Stabilise the night: a failed character load offers a retry instead of an endless wait, blocked audio can no longer break an action, repeated Coinkeeper bets are fresh wagers, the daily offering reports itself claimed, and battle health stays inside its bar.

- [x] Keep only Settings in the bottom tool strip, remove Night Watch, add uploaded music and persistent track/volume choices; verified with a temporary test player and 42 passing tests.

- [x] Open the realm at the Inn instead of the empty Cathedral; recreate illustrated navigation and compact transparent mission panels.
- [x] Generate a seated demon Coinkeeper, distant toilet entrance, menu ornaments, and eight additional class equipment choices.
- [x] Connect mission gear drops and timed toilet guarding to saved, authoritative rewards; verified saved loot, chosen hours/pay, early-collection denial and cancellation.
- [x] Verify touch navigation, phone/desktop containment, NPC interactions, mobile mission/battle/reward flow, and all 41 unit tests with a temporary test player.

- [x] Add 300 starting Petals, six illustrated monsters, and an authoritative 30%-win Inn Gold guessing game.
- [x] Remove green coverings and separate Attributes navigation; paginate shops, inventory, potions, Arena, chat, letters, and rankings without scrolling.
- [x] Verify starting balance, saved bets and retry safety, saved training, real hunt/battle rewards, active-timer shop pages, and phone/ultrawide containment with a temporary test player.

- [x] Replace green inventory attribute frames with charcoal gothic artwork; saved training verified as a temporary test player.
- [x] Add seven distinct illustrated equipment options per class with authoritative shop support; purchase and reload verified.
- [x] Generate and verify a new battle interface while retaining projectiles and playback controls; real mission, pause/resume/skip and mobile containment verified.

- [x] Remove shop-tier navigation, restore previous shop scenes, and generate item boxes shared by inventory and both shops without changing purchase rules.

- [x] Generate distinct weapon/magic shop art, shared game interface ornaments, and twelve attribute pictures.
- [x] Rotate authoritative shop equipment every thirty minutes with visible countdowns; verified expired/unavailable purchase rejection, training and adaptive layouts.

- [x] Recreate reference inventory with ten equipment positions, attributes below the loadout, illustrated backpack workshop and working item/training controls; verified saved training as a temporary test player.

- [x] Add the bloody-hand cursor and remove mission/adventure completion fees; verified zero-Gold start/completion and full rewards.

- [x] Rebuild animated two-sided combat, larger training controls and paper-doll inventory; polish seven room backgrounds.
- [x] Add level-scaled potions, two daily 50-Blood refills and a 100-Gold adventure completion cost with authoritative limits.
- [x] Connect guild membership/upgrades, private mail and shared rankings; require character selection/creation after sign-in.
- [x] Verify saved gameplay, security boundaries, animations and mobile/ultrawide containment.

- [x] Clean male portraits and remove baked-in profile/title screenshot layers.
- [x] Add looping uploaded ambient music with mute and browser-safe playback.
- [x] Add eight equipment illustrations per class and matching interface ornaments; verify screens and interactions.

- [x] Polish every location, shops, missions, inventory and attribute controls with uncrowded in-frame layouts.
- [x] Expand illustrated class equipment and enemies; add gold coin and red-petal currency assets.
- [x] Balance shop prices, unlock levels and experience through authoritative game actions.
- [x] Add a Google login screen before entering, remove duplicate Inn Blood meter, verify mobile/fullscreen/ultrawide and saved gameplay.

- [x] Current correction: supplied-style illustrated rooms, distinct backgrounds, nine-slice ornate borders, ambient candlelight and duplicate control cleanup.
- [x] Current correction: supplied male portraits and female Assassin retained, matching female variants for other classes; profile picture opens inventory.
- [x] Current correction: ten equipment positions per class, fifteen separate backpack spaces, illustrated weapons/armor/relics/rings/talisman and mounts.
- [x] Current correction: Arena fights real player characters; six matching monster portraits remain in Catacombs and missions.
- [x] Verified with a signed-in test player: gender changes for all four classes, gear purchase/equip/reload, distinct room images, real-player duel, saved cooldown, exactly-once reward replay, self-duel and farming denial, desktop and phone inventory containment.

- [x] Current expansion: every location, activity, battle, sign-in, settings and chat inside the browser-filling frame, with fullscreen control.
- [x] Current expansion: twelve trainable class-weighted stats, uncapped leveling, secure gold and rarity equipment.
- [x] Current expansion: generated shop, monster and equipment artwork; NPC dialogue and shared world chat.
- [x] Verified with a temporary signed-in player: twelve-stat training, magic equipment purchase/equip, chat send/read, monster hunt/combat/rewards, reload persistence, all thirteen menu destinations and phone/desktop containment.

- [x] Current correction: match the supplied stone sidebar, illustrated navigation, framed hub/Inn and in-scene character creation; verified selections and desktop/tablet/mobile layouts.

- [x] Foundation: Google-only accounts, saved characters, supplied artwork, Cathedral and character screen.
- [x] Main gameplay: Inn, server-timed missions, energy, combat and rewards.
- [x] Progression delivered: attributes, inventory, equipment shops and mounts.

## Future systems not delivered in this expansion
- Coven wars remain outside this expansion. Potions, membership/upgrades, private mail, shared rankings and player Arena are now connected.
- Licensed music and comprehensive long-term economy balancing.
## Seasons, Titan and MageKnight (December 2026)
- [x] Four-month seasons with an automatic Titan crowning (first in the Hall of Blood); nothing restarts between seasons.
- [x] MageKnight class with portraits, emblem, powers, attack sound, projectile and eight gear pieces.
- [x] Female/Male buttons at character creation show the hero's own pictures.

## Phones, Instagram reward, strict calendar (17 December 2026)
- [x] Instagram follow reward: 5,000 Gold once per account at the Hooded One.
- [x] Strict daily calendar: a missed day restarts the board from day 1.
- [x] Phone pass: chat button no longer covers controls, shops use the full width, hero creation no longer overlaps, Hall of Blood columns fit.
- [ ] Further quality-of-life additions for long-term play (only the calendar streak count was added; waiting on which ones the user wants).
- [ ] Battle, Arena duel, world map and Settings were not looked at on a phone in this pass.

## Menu and phones (18 December 2026)
- [x] Companions and the Pet Trail removed completely.
- [x] Painted menu icons, larger player card with level bar, Settings in three tabs (Sound, Display, Account) with larger text and calm effects.
- [x] Phone top bar with purse and hero, bigger touch targets.
- [x] Grave Digger and its paid extra world-map hunts removed completely at the user's request.
- [ ] None of this was opened in the running game (the user asked for no testing); phone screens especially need a look.

