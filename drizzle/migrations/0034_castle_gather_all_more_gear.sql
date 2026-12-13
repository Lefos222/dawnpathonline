DO $mig$
DECLARE def text; a text; b text; branch text;
BEGIN
 def:=pg_get_functiondef('public.dawn_castle(text,jsonb)'::regprocedure);
 a:=E'ELSIF p_action=''castlegather'' THEN\n res:=p_payload->>''resource'';';
 IF position(a in def)=0 THEN RAISE EXCEPTION 'gather block not found'; END IF;
 def:=replace(def,a,E'ELSIF p_action=''castlegather'' THEN\n RAISE EXCEPTION ''Wood and Stone are no longer gathered by hand.'';\n res:=p_payload->>''resource'';');
 b:=E'\nELSIF p_action=''castlebuild'' THEN';
 IF position(b in def)=0 THEN RAISE EXCEPTION 'build block not found'; END IF;
 branch:=$b$
ELSIF p_action='castlecollectall' THEN
  cw:=0; cs:=0; cg:=0; n:=0;
  FOREACH b IN ARRAY ARRAY['lumber','quarry','vault','academy'] LOOP
   lvl:=COALESCE((k.buildings->>b)::int,0);
   CONTINUE WHEN lvl<1;
   rate:=CASE b WHEN 'lumber' THEN 30*lvl WHEN 'quarry' THEN 30*lvl WHEN 'vault' THEN 10*lvl*public.dawn_gold_scale(c.level) ELSE 2*lvl*c.level END;
   ends:=CASE b WHEN 'lumber' THEN k.wood_at WHEN 'quarry' THEN k.stone_at WHEN 'vault' THEN k.gold_at ELSE k.xp_at END;
   hours:=least(8.0,greatest(0.0,extract(epoch FROM now()-ends)/3600.0));
   acc:=COALESCE(floor(rate*hours)::int,0);
   CONTINUE WHEN acc<1;
   gain:=acc;
   IF b='lumber' THEN gain:=least(acc,cap-k.wood); CONTINUE WHEN gain<1; k.wood:=k.wood+gain; cw:=gain;
   ELSIF b='quarry' THEN gain:=least(acc,cap-k.stone); CONTINUE WHEN gain<1; k.stone:=k.stone+gain; cs:=gain;
   ELSIF b='vault' THEN c.gold:=c.gold+gain; cg:=gain;
   ELSE
    c.xp:=c.xp+gain; n:=gain;
    WHILE c.xp>=floor(40*power(c.level,1.4)) LOOP c.xp:=c.xp-floor(40*power(c.level,1.4)); c.level:=c.level+1; c.attribute_points:=c.attribute_points+5; IF c.level%5=0 THEN c.bloodstones:=c.bloodstones+2; END IF; END LOOP;
   END IF;
   ends:=now()-make_interval(secs=>greatest(0.0,(rate*hours-gain)/rate*3600.0));
   IF b='lumber' THEN k.wood_at:=ends; ELSIF b='quarry' THEN k.stone_at:=ends; ELSIF b='vault' THEN k.gold_at:=ends; ELSE k.xp_at:=ends; END IF;
  END LOOP;
  IF cw+cs+cg+n<1 THEN RAISE EXCEPTION 'Nothing to gather yet.'; END IF;
  result:=jsonb_build_object('gains',jsonb_build_object('wood',cw,'stone',cs,'gold',cg,'xp',n));$b$;
 def:=replace(def,b,branch||b);
 EXECUTE def;
END $mig$;

INSERT INTO public.gear_catalog(catalog_id,definition) VALUES
(292,'{"art": "dusk-0", "name": "Seraph-Slayer Greatsword", "shop": "The Armory", "slot": "Main Hand", "stat": "str", "tier": 3, "class": "Bloodwarrior", "requiredLevel": 25}'::jsonb),
(293,'{"art": "dusk-1", "name": "Twin Crescent War Axes", "shop": "The Armory", "slot": "Main Hand", "stat": "pen", "tier": 1, "class": "Bloodwarrior", "requiredLevel": 5}'::jsonb),
(294,'{"art": "dusk-2", "name": "Impaler’s War Spear", "shop": "The Armory", "slot": "Main Hand", "stat": "str", "tier": 0, "class": "Bloodwarrior", "requiredLevel": 1, "secondary": "pen"}'::jsonb),
(295,'{"art": "dusk-3", "name": "Chained Morningstar", "shop": "The Armory", "slot": "Main Hand", "stat": "pen", "tier": 2, "class": "Bloodwarrior", "requiredLevel": 12}'::jsonb),
(296,'{"art": "dusk-4", "name": "Widow’s Kiss Stiletto", "shop": "The Armory", "slot": "Main Hand", "stat": "agi", "tier": 0, "class": "Shadow Assassin", "requiredLevel": 1}'::jsonb),
(297,'{"art": "dusk-5", "name": "Ravenwing Hand Crossbow", "shop": "The Armory", "slot": "Main Hand", "stat": "pre", "tier": 1, "class": "Shadow Assassin", "requiredLevel": 5, "secondary": "pen"}'::jsonb),
(298,'{"art": "dusk-6", "name": "Bladed Shadow Chakram", "shop": "The Armory", "slot": "Main Hand", "stat": "spd", "tier": 2, "class": "Shadow Assassin", "requiredLevel": 12}'::jsonb),
(299,'{"art": "dusk-7", "name": "Viper Fang Whip-Blade", "shop": "The Armory", "slot": "Main Hand", "stat": "agi", "tier": 3, "class": "Shadow Assassin", "requiredLevel": 25}'::jsonb),
(300,'{"art": "dusk-8", "name": "Staff of the Weeping Skull", "shop": "The Alchemist", "slot": "Main Hand", "stat": "mag", "tier": 1, "class": "Necromancer", "requiredLevel": 5, "secondary": "pen"}'::jsonb),
(301,'{"art": "dusk-9", "name": "Bone Harvest Wand", "shop": "The Alchemist", "slot": "Main Hand", "stat": "mag", "tier": 0, "class": "Necromancer", "requiredLevel": 1}'::jsonb),
(302,'{"art": "dusk-10", "name": "Soulbound Orb Staff", "shop": "The Alchemist", "slot": "Main Hand", "stat": "wis", "tier": 2, "class": "Necromancer", "requiredLevel": 12}'::jsonb),
(303,'{"art": "dusk-11", "name": "Censer of Black Plague", "shop": "The Alchemist", "slot": "Main Hand", "stat": "wis", "tier": 1, "class": "Plague Bringer", "requiredLevel": 5, "secondary": "pen"}'::jsonb),
(304,'{"art": "dusk-12", "name": "Leechglass Lance", "shop": "The Alchemist", "slot": "Main Hand", "stat": "mag", "tier": 2, "class": "Plague Bringer", "requiredLevel": 12}'::jsonb),
(305,'{"art": "dusk-13", "name": "Rotfang Cleaver", "shop": "The Armory", "slot": "Main Hand", "stat": "str", "tier": 0, "class": "Plague Bringer", "requiredLevel": 1}'::jsonb),
(306,'{"art": "dusk-14", "name": "Tome of Flayed Pages", "shop": "The Alchemist", "slot": "Off-Hand / Relic", "stat": "mag", "tier": 1, "class": "Necromancer", "requiredLevel": 5, "secondary": "res"}'::jsonb),
(307,'{"art": "dusk-15", "name": "Bat-Wing Tower Shield", "shop": "The Armory", "slot": "Off-Hand / Relic", "stat": "arm", "tier": 2, "class": "Bloodwarrior", "requiredLevel": 12}'::jsonb),
(308,'{"art": "dusk-16", "name": "Dreadknight Horned Helm", "shop": "The Armory", "slot": "Head", "stat": "arm", "tier": 1, "class": "Bloodwarrior", "requiredLevel": 5}'::jsonb),
(309,'{"art": "dusk-17", "name": "Assassin’s Raven Hood", "shop": "The Armory", "slot": "Head", "stat": "agi", "tier": 0, "class": "Shadow Assassin", "requiredLevel": 1, "secondary": "res"}'::jsonb),
(310,'{"art": "dusk-18", "name": "Crown of Black Candles", "shop": "The Armory", "slot": "Head", "stat": "mag", "tier": 3, "class": "Necromancer", "requiredLevel": 25}'::jsonb),
(311,'{"art": "dusk-19", "name": "Beaked Pestilence Hood", "shop": "The Armory", "slot": "Head", "stat": "res", "tier": 2, "class": "Plague Bringer", "requiredLevel": 12}'::jsonb),
(312,'{"art": "dusk-20", "name": "Bloodforged Dragon Cuirass", "shop": "The Armory", "slot": "Chest", "stat": "arm", "tier": 3, "class": "Bloodwarrior", "requiredLevel": 25, "secondary": "vit"}'::jsonb),
(313,'{"art": "dusk-21", "name": "Nightstalker Harness", "shop": "The Armory", "slot": "Chest", "stat": "spd", "tier": 1, "class": "Shadow Assassin", "requiredLevel": 5}'::jsonb),
(314,'{"art": "dusk-22", "name": "Robes of the Bone Choir", "shop": "The Armory", "slot": "Chest", "stat": "wis", "tier": 0, "class": "Necromancer", "requiredLevel": 1}'::jsonb),
(315,'{"art": "dusk-23", "name": "Stitched Flesh Coat", "shop": "The Armory", "slot": "Chest", "stat": "vit", "tier": 1, "class": "Plague Bringer", "requiredLevel": 5, "secondary": "arm"}'::jsonb),
(316,'{"art": "dusk-24", "name": "Spiked Warlord Gauntlets", "shop": "The Armory", "slot": "Gloves", "stat": "str", "tier": 1, "class": "Bloodwarrior", "requiredLevel": 5}'::jsonb),
(317,'{"art": "dusk-25", "name": "Clawed Thief’s Gloves", "shop": "The Armory", "slot": "Gloves", "stat": "pre", "tier": 0, "class": "Shadow Assassin", "requiredLevel": 1}'::jsonb),
(318,'{"art": "dusk-26", "name": "Skeletal Hand Wraps", "shop": "The Armory", "slot": "Gloves", "stat": "mag", "tier": 2, "class": "Necromancer", "requiredLevel": 12, "secondary": "pre"}'::jsonb),
(319,'{"art": "dusk-27", "name": "Venom-Stained Gloves", "shop": "The Armory", "slot": "Gloves", "stat": "res", "tier": 0, "class": "Plague Bringer", "requiredLevel": 1}'::jsonb),
(320,'{"art": "dusk-28", "name": "Ironclad Sabatons", "shop": "The Armory", "slot": "Boots", "stat": "arm", "tier": 0, "class": "Bloodwarrior", "requiredLevel": 1}'::jsonb),
(321,'{"art": "dusk-29", "name": "Silent Step Boots", "shop": "The Armory", "slot": "Boots", "stat": "spd", "tier": 2, "class": "Shadow Assassin", "requiredLevel": 12, "secondary": "vit"}'::jsonb),
(322,'{"art": "dusk-30", "name": "Gravewalker Sandals", "shop": "The Armory", "slot": "Boots", "stat": "wis", "tier": 1, "class": "Necromancer", "requiredLevel": 5}'::jsonb),
(323,'{"art": "dusk-31", "name": "Shroud of Buzzing Flies", "shop": "The Armory", "slot": "Cloak", "stat": "res", "tier": 3, "class": "Plague Bringer", "requiredLevel": 25}'::jsonb),
(324,'{"art": "dusk-32", "name": "Ring of the Blood Moon", "shop": "The Alchemist", "slot": "Ring", "stat": "lee", "tier": 2, "class": "Bloodwarrior", "requiredLevel": 12, "secondary": "lck"}'::jsonb),
(325,'{"art": "dusk-33", "name": "Serpent Coil Ring", "shop": "The Alchemist", "slot": "Ring", "stat": "agi", "tier": 0, "class": "Shadow Assassin", "requiredLevel": 1}'::jsonb),
(326,'{"art": "dusk-34", "name": "Amulet of the Bat Queen", "shop": "The Alchemist", "slot": "Amulet", "stat": "lee", "tier": 1, "class": "Bloodwarrior", "requiredLevel": 5}'::jsonb),
(327,'{"art": "dusk-35", "name": "Phylactery Pendant", "shop": "The Alchemist", "slot": "Amulet", "stat": "mag", "tier": 3, "class": "Necromancer", "requiredLevel": 25, "secondary": "vit"}'::jsonb),
(328,'{"art": "dusk-36", "name": "Raven Skull Talisman", "shop": "The Alchemist", "slot": "Talisman", "stat": "lck", "tier": 0, "class": "Shadow Assassin", "requiredLevel": 1}'::jsonb),
(329,'{"art": "dusk-37", "name": "Vial of Saint’s Blood", "shop": "The Alchemist", "slot": "Off-Hand / Relic", "stat": "vit", "tier": 1, "class": "Plague Bringer", "requiredLevel": 5}'::jsonb),
(330,'{"art": "dusk-38", "name": "Mantle of Crimson Feathers", "shop": "The Armory", "slot": "Cloak", "stat": "vit", "tier": 2, "class": "Bloodwarrior", "requiredLevel": 12, "secondary": "arm"}'::jsonb),
(331,'{"art": "dusk-39", "name": "Hourglass of Stolen Years", "shop": "The Alchemist", "slot": "Talisman", "stat": "lck", "tier": 3, "class": "Necromancer", "requiredLevel": 25}'::jsonb)
ON CONFLICT (catalog_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.dawn_shop_available(p_catalog integer, p_epoch bigint)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$ SELECT p_catalog BETWEEN 0 AND 331 AND mod(p_catalog%10+p_epoch,2)=0 $function$;
