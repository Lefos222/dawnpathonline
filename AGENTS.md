<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Game architecture
- Derive favicon and install icons from one asset to keep branding consistent.
- Keep device-local audio preferences in Settings and switch tracks on the shared ambient audio instance; no overlapping players or progression changes.
- Keep Inn contracts, toilet guarding and new equipment in client-safe modules; reuse transactional watch settlement and class-filtered catalog drops so presentation cannot alter rewards.
- Keep all artwork references in a client-safe asset manifest; cropped extracts retain the exact supplied art and can be replaced independently.
- Use authenticated server functions calling transactional database game actions for every progression mutation; the browser only renders returned state and battle logs.
- Keep game locations in a single persistent game shell with contextual views so resources and active timers remain visible across locations.
- Render reference scenes with aspect-ratio-locked frames and aligned live controls; keep gameplay state outside the presentation frame so restyling cannot change progression.
- Mount all contextual panels, activity controls, combat results and world chat inside the viewport-bound reference world; this prevents any menu flow from escaping below the illustrated frame.
- Extend game mutations through the authenticated transactional expansion RPC and keep world-chat sends rate-limited under a character lock; this preserves authoritative progression and shared-chat safety.
- Keep equipped items in a separate slot-keyed loadout and backpack items in their own list; transactional swaps prevent duplication and preserve independent capacity.
- Resolve asynchronous player duels under ordered character locks with unique request IDs, cooldowns and pair limits; this makes rewards exactly-once without modifying offline opponents.
- Centralize gender portraits and item/room artwork in the client-safe illustrated manifest, and use nine-slice supplied ornament borders; this keeps all displays consistent without stretching artwork.
- Preserve legacy asset-manifest exports when replacing artwork APIs; already-open preview modules must still link successfully during updates.

- Keep the class equipment catalog, tier gates and reward formulas aligned between client previews and transactional database actions; deny retired purchase paths so alternate calls cannot bypass pacing.
- Keep multi-stat gear in step on both sides: a catalog row's `secondary` stat (every third row, chosen by slot) and an awarded item's `stats` map must match `catalogSecondary()`/`itemStats()` in `src/lib/game-rules.ts`; equipping and unequipping move every stat in `stats`, never just `stat`/`bonus`.
- Render shops as class-filtered tier collections with one selected item inspector, and dungeons as paged floors; this keeps the room artwork visible without flooding the frame.
- Use transparent isolated ornament assets for live titles and controls, never scenery rectangles or baked-in portraits; this prevents duplicate characters and mismatched edges.
- Keep ambient playback in one browser-only audio instance, unlocked by user interaction and shared across room changes; this prevents overlapping tracks and autoplay failures.
- Render combat from authoritative ordered logs with shared class projectile art; animation speed, pause and skip must never change rewards.
- Store consumables, finite battle buffs and social mutations under character locks, using participant-only mail reads; this prevents stacked buffs, double spends and private-message leaks.
- Keep adventure reward previews aligned with the server, including Coven bonuses; this prevents misleading earnings.
- Keep backpack capacity aligned across previews and transactional reward/purchase/unequip checks; paginate pre-existing surplus without deleting owned gear when capacity decreases.
- Derive shop shipments from server-time epochs and validate stock plus purchase epochs under the existing character lock; client clocks cannot bypass rotations or buy expired selections.
- Use the generated UI manifest for shared ornament art and per-stat pictures, preserving legacy artwork exports; reusable frames keep live controls adaptive without baked-in text.
- Present shop stock as one class-filtered collection without tier navigation; preserve catalog level gates and server purchase checks independently of presentation.
- Append equipment varieties without changing existing catalog IDs, and synchronize definitions plus rotation bounds with the authoritative catalog; saved items and purchases must remain stable.
- Apply generated battle and training ornaments as nine-slice frames around live controls, preserving room artwork and authoritative combat playback.
- Resolve Inn guesses under the existing character lock with unique request records and server-only randomness; retries must never reroll or spend twice.
- Paginate equipment and compact training, and switch mobile inventory panes, instead of overflowing the viewport; all items and attributes remain reachable without scroll.
- Change database game rules only through the migration tool, then confirm the live function matches the client formula (level curve `floor(40 * level^1.4)`, uncapped); a migration file committed by hand never reaches the database and leaves previews and rewards out of step.
- Keep the equipment catalog class-free: any class buys, equips and drops any catalog item, and the `class` field only picks artwork. Do not reintroduce class filters in shops, loadout swaps or victory drops.
- Play every effect through `playGameSound` from the uploaded effect files, and drive cursor states and cursor sounds from the one document-level listener in `cursor-effects.ts`; components never add their own click sounds, which would double them.

- Schedule recorded NPC speech only for the current room at ten-minute intervals, staggering the Inn keepers and sharing existing audio preferences; cancel playback on room changes to avoid overlapping or offscreen voices.

- Resolve imported cross-project media against the owning project host in a single client-safe manifest; game-relative asset URLs cannot serve another project’s files.

- Keep Castle and Wheel of Fate numbers (costs, build times, yields, storage, prize table) identical in `src/lib/castle-rules.ts`, `src/lib/wheel-rules.ts` and the `dawn_castle`/`dawn_wheel` database functions; the client only previews, and a drifted preview shows costs the game then refuses.
- Call castle and wheel actions through `gameAction` (actions prefixed `castle`/`wheel`), which routes them to their own transactional functions under the character lock; wheel spins carry a request ID so a retry never rerolls or charges twice.
- Keep spoken NPC quotes in `npc-recordings.ts` as lists per speaker and play them through `playNpcVoice`; written chatter stays silent so voices never overlap.
- Play the Astrion intro from `GameEntry` before `DawnGame` mounts on every opening; it holds no game state, so saves and sign-in are untouched.
- Shops sell at the buyer's level with no level lock (`gearPrice`/`gearBonus`, mirrored in `dawn_loadout`); `requiredLevel` only limits victory drops.
- Inn contracts come from the generator in `mission-variants.ts`; the `mission` action carries the contract `name` and `look` for display only, and the database still pays by tier 1-3.
- Append monsters only at the end of `monsters`, extending `dawn_expand` hunt names and range, `dungeonRegions` and `monsterLore` together; list position is the Catacomb slot.
- Keep the monthly board identical in `board-rules.ts` and `dawn_board` (one claim per UTC day, in order, layout seeded by year and month) via action `boardclaim`; the old `daily` action stays refused so both cannot pay.
- `scheduleNpcVoices` owns every unprompted NPC line and remembers each keeper's last line so none repeats within ten minutes, even across room changes.
- Catacombs are a linear path (`characters.catacomb_stage`, `dawn_catacomb`, combat scaling keyed on the activity's `stage`); keep `catacomb-rules.ts` previews identical to those functions, and Caravan numbers identical in `castle-rules.ts` and `dawn_castle` (`castletribute`).
- Keep class kits (`classKit`/`classTalent` in `balance-rules.ts`) and the weekend multiplier (`weekend-rules.ts`) identical to `dawn_combat` and `dawn_arena`; creation text and previews must never promise what fights do not pay.
- `HeroOpening` plays once from the `create` response and holds no game state; character creation lives in `character-creation.tsx` inside the stage frame.
- Keep season arithmetic identical in `season-rules.ts` and `dawn_season_number`/`dawn_season_start`; `dawn_season_settle` (run by the `dawn-season-titan` cron job and on every Hall of Blood read) is the only writer of `season_titans`, so a Titan is crowned exactly once per season.
- A new class needs, together: the `characters_class_check` constraint, its branches in `dawn_combat` and `dawn_arena` (primary stat and ability name fall through to Shadow Assassin otherwise), `classKit`, portraits, emblem, projectile and attack sound; never touch `classNames` in `game-rules.ts`, which only seeds the original 160 catalog rows.
- Gift codes (`dawn_redeem`) and the Instagram follow reward (`dawn_instagram` `request`, paid at once on trust) pay once per hero, keyed `(character_id, code)` in `gift_redemptions`, capped at three per account and code; rows outlive a deleted hero so delete-and-recreate cannot pay again. Game owners are rows in `user_roles` checked by `has_role` in the database.
