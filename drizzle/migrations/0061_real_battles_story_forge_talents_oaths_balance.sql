ALTER TABLE public.characters
 ADD COLUMN IF NOT EXISTS story_step integer NOT NULL DEFAULT 0,
 ADD COLUMN IF NOT EXISTS talents jsonb NOT NULL DEFAULT '{}'::jsonb,
 ADD COLUMN IF NOT EXISTS iron integer NOT NULL DEFAULT 0,
 ADD COLUMN IF NOT EXISTS oaths jsonb NOT NULL DEFAULT '{}'::jsonb,
 ADD COLUMN IF NOT EXISTS oath_total integer NOT NULL DEFAULT 0,
 ADD COLUMN IF NOT EXISTS fight jsonb;
CREATE INDEX IF NOT EXISTS dawn_transactions_recent ON public.transactions(character_id,created_at);

-- How far a stat reaches, whatever the level: 0 to 1, never quite 1.
CREATE OR REPLACE FUNCTION public.dawn_ratio(x numeric, lvl integer) RETURNS numeric LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $f$
 SELECT greatest(0,x)/(greatest(0,x)+5*greatest(1,lvl)+30) $f$;

-- One fighter, from a hero's attributes, gear, potions, bloodline, class and talents.
CREATE OR REPLACE FUNCTION public.dawn_fighter(c public.characters, p_against integer) RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path TO 'public' AS $f$
DECLARE a jsonb:=public.dawn_effective_attributes(c.attributes,c.potion_buffs); t jsonb:=coalesce(c.talents,'{}'); prim numeric; atk numeric; hp numeric; lv int:=greatest(1,p_against);
BEGIN
prim:=CASE c.class WHEN 'Bloodwarrior' THEN (a->>'str')::numeric WHEN 'Necromancer' THEN (a->>'mag')::numeric WHEN 'Plague Bringer' THEN ((a->>'mag')::numeric+(a->>'wis')::numeric)/2 WHEN 'MageKnight' THEN ((a->>'str')::numeric+(a->>'mag')::numeric)/2 ELSE (a->>'agi')::numeric END;
atk:=(10+c.level*2)*(1+prim/10)*0.9*(CASE c.class WHEN 'Bloodwarrior' THEN 1.08 WHEN 'Necromancer' THEN 1.2 WHEN 'MageKnight' THEN 1.24 WHEN 'Plague Bringer' THEN 1.04 ELSE 1 END)*(CASE WHEN c.race='Spirit' THEN 0.94 ELSE 1 END)*(1+0.5*public.dawn_ratio((a->>'pen')::numeric,lv))*(1+0.02*coalesce((t->>'fury')::int,0));
hp:=(a->>'vit')::numeric*5*(c.level+1)*(CASE WHEN c.class='Bloodwarrior' THEN 1.05 ELSE 1 END)*(CASE c.race WHEN 'Human' THEN 1.06 WHEN 'Elf' THEN 0.94 ELSE 1 END)*(1+0.02*coalesce((t->>'blood')::int,0));
RETURN jsonb_build_object('name',c.name,'class',c.class,'race',c.race,'level',c.level,'atk',floor(greatest(1,atk)),'max',floor(greatest(1,hp)),'hp',floor(greatest(1,hp)),
 'crit',round(0.03+0.5*public.dawn_ratio(((a->>'lck')::numeric+(a->>'pre')::numeric)/2,lv)+(CASE WHEN c.class='Shadow Assassin' THEN 0.05 ELSE 0 END)+0.01*least(15,coalesce((t->>'edge')::int,0)),4),
 'critx',CASE c.race WHEN 'Vampire' THEN 2.2 WHEN 'Human' THEN 1.9 ELSE 2 END,
 'dodge',round(least(0.5,0.02+0.35*public.dawn_ratio(((a->>'agi')::numeric+(a->>'spd')::numeric)/2,lv)+(CASE WHEN c.class='Shadow Assassin' THEN 0.05 ELSE 0 END)+(CASE WHEN c.race='Elf' THEN 0.08 ELSE 0 END)),4),
 'resist',round(least(0.75,0.6*public.dawn_ratio(((a->>'arm')::numeric+(a->>'res')::numeric)/2,lv)+(CASE WHEN c.race='Spirit' THEN 0.08 ELSE 0 END)+0.01*least(20,coalesce((t->>'stone')::int,0))),4),
 'steal',round(0.2*public.dawn_ratio((a->>'lee')::numeric,lv)+(CASE WHEN c.race='Vampire' THEN 0.04 ELSE 0 END),4),
 'power',1+0.04*coalesce((t->>'might')::int,0),'heart',1+0.05*least(10,coalesce((t->>'heart')::int,0)),'cd',2,'poison',0,'ptot',0);
END $f$;

-- One creature. It grows with its level the way a hero of that level does.
CREATE OR REPLACE FUNCTION public.dawn_beast(p_level integer, p_hp numeric, p_atk numeric, p_trait integer) RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $f$
 SELECT jsonb_build_object('level',p_level,'max',v.hp,'hp',v.hp,'atk',v.atk,'trait',v.t,
  'crit',CASE v.t WHEN 2 THEN 0.22 ELSE 0.08 END,'critx',1.8,'dodge',CASE v.t WHEN 1 THEN 0.16 ELSE 0.04 END,'resist',CASE v.t WHEN 3 THEN 0.2 ELSE 0.05 END,'steal',CASE v.t WHEN 4 THEN 0.2 ELSE 0 END,'power',1,'heart',1,'cd',0,'poison',0,'ptot',0)
 FROM (SELECT ((p_trait%5)+5)%5 AS t, floor((70+38*p_level+4.6*p_level*p_level)*p_hp*(CASE WHEN ((p_trait%5)+5)%5=0 THEN 1.15 ELSE 1 END)) AS hp, floor((11+7*p_level+2.2*p_level*p_level)*p_atk) AS atk) v $f$;

-- One blow in a fight. me is 'h' (hero) or 'f' (foe).
CREATE OR REPLACE FUNCTION public.dawn_blow(s jsonb, me text, mv text) RETURNS jsonb LANGUAGE plpgsql VOLATILE SET search_path TO 'public' AS $f$
DECLARE a jsonb:=s->me; you text:=CASE me WHEN 'h' THEN 'f' ELSE 'h' END; d jsonb:=s->you; r int:=(s->>'r')::int; cls text:=coalesce(a->>'class',''); dcl text:=coalesce(d->>'class',''); dmg numeric; ab text:='Strike'; crit numeric:=(a->>'crit')::numeric; heal numeric:=0; ahp numeric:=(a->>'hp')::numeric; amax numeric:=(a->>'max')::numeric; dhp numeric:=(d->>'hp')::numeric; landed bool:=true; pow numeric:=(a->>'power')::numeric;
BEGIN
IF mv='draught' THEN
 heal:=least(amax-ahp,floor(amax*0.3*(a->>'heart')::numeric)); ahp:=ahp+heal; dmg:=0; ab:='Blood Draught';
 a:=a||jsonb_build_object('draughts',greatest(0,coalesce((a->>'draughts')::int,0)-1),'hp',ahp);
ELSE
 dmg:=(a->>'atk')::numeric*(0.88+random()*0.24)*(1+greatest(0,r-10)*0.12);
 IF mv='guard' THEN ab:='Guard'; dmg:=dmg*0.4; a:=a||'{"guard":true}';
 ELSIF mv='heavy' THEN ab:='Heavy Blow'; dmg:=dmg*2;
 ELSIF mv='power' THEN
  ab:=CASE cls WHEN 'Bloodwarrior' THEN 'Blood Cleave' WHEN 'Necromancer' THEN 'Soul Drain' WHEN 'Plague Bringer' THEN 'Pestilence' WHEN 'MageKnight' THEN 'Runic Strike' ELSE 'Shadow Execution' END;
  dmg:=dmg*pow*(CASE cls WHEN 'Bloodwarrior' THEN 1.5 WHEN 'Necromancer' THEN 1.4 WHEN 'Plague Bringer' THEN 1.1 WHEN 'MageKnight' THEN 1.35 ELSE 1.6 END); a:=a||'{"cd":3}';
  IF cls='Shadow Assassin' THEN crit:=crit+0.2; END IF;
 END IF;
 IF cls='Bloodwarrior' AND ahp*2<amax THEN dmg:=dmg*1.15; END IF;
 IF cls='MageKnight' AND r%2=0 THEN dmg:=dmg*1.12; END IF;
 IF cls='Plague Bringer' AND (d->>'poison')::int>0 THEN dmg:=dmg*1.08; END IF;
 IF (d->>'stagger')::bool THEN dmg:=dmg*1.5; d:=d-'stagger'; END IF;
 IF random()<(d->>'dodge')::numeric AND NOT coalesce((d->>'guard')::bool,false) THEN
  dmg:=0; landed:=false; ab:='Dodged';
 ELSE
  IF (cls='Shadow Assassin' AND r=1) OR random()<least(0.75,crit) THEN dmg:=dmg*(a->>'critx')::numeric; ab:=ab||' · Critical'; END IF;
  dmg:=dmg*(1-(d->>'resist')::numeric)*(CASE WHEN d->>'race'='Vampire' THEN 1.06 ELSE 1 END);
  IF (d->>'guard')::bool THEN dmg:=dmg*0.35; IF mv='heavy' THEN a:=a||'{"stagger":true}'; ab:=ab||' · Turned aside'; END IF; END IF;
  IF (d->>'ward')::bool THEN dmg:=dmg*0.75; d:=d-'ward'; END IF;
  IF dcl='Necromancer' AND r=1 THEN dmg:=dmg*0.5; END IF;
  IF dcl='Plague Bringer' AND (a->>'poison')::int>0 THEN dmg:=dmg*0.92; END IF;
  IF (dcl='Bloodwarrior' AND cls='Shadow Assassin') OR (dcl='Shadow Assassin' AND cls='Necromancer') OR (dcl='Necromancer' AND cls='Plague Bringer') OR (dcl='Plague Bringer' AND cls='Bloodwarrior') THEN dmg:=dmg*0.9; END IF;
  dmg:=greatest(1,floor(dmg)); dhp:=greatest(0,dhp-dmg);
  heal:=dmg*(a->>'steal')::numeric;
  IF mv='power' THEN
   IF cls='Necromancer' THEN heal:=heal+dmg*0.15; END IF;
   IF cls='Bloodwarrior' AND random()<0.2 THEN heal:=heal+amax*0.05; END IF;
   IF cls='MageKnight' THEN a:=a||'{"ward":true}'; END IF;
   IF cls='Plague Bringer' THEN d:=d||'{"poison":3}'; END IF;
  END IF;
  heal:=least(amax-ahp,floor(heal)); ahp:=ahp+heal;
 END IF;
 a:=a||jsonb_build_object('hp',ahp); d:=d||jsonb_build_object('hp',dhp);
END IF;
s:=s||jsonb_build_object(me,a,you,d);
RETURN s||jsonb_build_object('log',(s->'log')||jsonb_build_array(jsonb_build_object('actor',CASE me WHEN 'h' THEN 'player' ELSE 'enemy' END,'ability',ab,'damage',dmg::int,'heal',heal::int,'round',r,'playerHp',(s->'h'->>'hp')::numeric::int,'enemyHp',(s->'f'->>'hp')::numeric::int)));
END $f$;

-- One full round: poison, the hero's move, the foe's answer, and the foe's next intention.
CREATE OR REPLACE FUNCTION public.dawn_round(s jsonb, mv text) RETURNS jsonb LANGUAGE plpgsql VOLATILE SET search_path TO 'public' AS $f$
DECLARE w text; o text; x jsonb; tick numeric; fm text; q numeric; n numeric;
BEGIN
s:=s||jsonb_build_object('r',(s->>'r')::int+1);
FOREACH w IN ARRAY ARRAY['h','f'] LOOP
 x:=s->w; x:=(x-'guard')||jsonb_build_object('cd',greatest(0,(x->>'cd')::int-1));
 IF (x->>'poison')::int>0 THEN
  tick:=floor(least((x->>'max')::numeric*0.05,(x->>'max')::numeric*0.25-(x->>'ptot')::numeric));
  x:=x||jsonb_build_object('poison',(x->>'poison')::int-1);
  IF tick>0 THEN
   x:=x||jsonb_build_object('hp',greatest(0,(x->>'hp')::numeric-tick),'ptot',(x->>'ptot')::numeric+tick); s:=s||jsonb_build_object(w,x);
   s:=s||jsonb_build_object('log',(s->'log')||jsonb_build_array(jsonb_build_object('actor',CASE w WHEN 'f' THEN 'player' ELSE 'enemy' END,'ability','Poison','damage',tick::int,'heal',0,'round',(s->>'r')::int,'playerHp',(s->'h'->>'hp')::numeric::int,'enemyHp',(s->'f'->>'hp')::numeric::int)));
  END IF;
 END IF;
 s:=s||jsonb_build_object(w,x);
END LOOP;
fm:=coalesce(s->>'intent','attack');
IF s->'f'->>'class' IS NOT NULL THEN fm:=CASE WHEN (s->'f'->>'cd')::int=0 THEN 'power' ELSE 'attack' END; END IF;
IF fm='guard' THEN s:=jsonb_set(s,'{f,guard}','true'); END IF;
IF (s->'h'->>'hp')::numeric>0 AND (s->'f'->>'hp')::numeric>0 THEN s:=public.dawn_blow(s,'h',mv); END IF;
IF (s->'h'->>'hp')::numeric>0 AND (s->'f'->>'hp')::numeric>0 THEN s:=public.dawn_blow(s,'f',fm); END IF;
IF s ? 'intent' THEN q:=random(); s:=s||jsonb_build_object('intent',CASE WHEN fm<>'heavy' AND q<coalesce((s->>'fury')::numeric,0.24) THEN 'heavy' WHEN q>0.86 AND fm<>'guard' THEN 'guard' ELSE 'attack' END); END IF;
RETURN s;
END $f$;

-- A move for a fighter nobody is steering.
CREATE OR REPLACE FUNCTION public.dawn_instinct(s jsonb) RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $f$
 SELECT CASE WHEN coalesce((s->'h'->>'draughts')::int,0)>0 AND (s->'h'->>'hp')::numeric<(s->'h'->>'max')::numeric*0.35 THEN 'draught' WHEN (s->'h'->>'cd')::int<=1 THEN 'power' ELSE 'strike' END $f$;

-- A whole fight at once: contracts, Catacombs and Arena duels.
CREATE OR REPLACE FUNCTION public.dawn_duel(h jsonb, f jsonb) RETURNS jsonb LANGUAGE plpgsql VOLATILE SET search_path TO 'public' AS $f$
DECLARE s jsonb:=jsonb_build_object('r',0,'h',h,'f',f,'log','[]'::jsonb);
BEGIN
WHILE (s->'h'->>'hp')::numeric>0 AND (s->'f'->>'hp')::numeric>0 AND (s->>'r')::int<60 LOOP s:=public.dawn_round(s,public.dawn_instinct(s)); END LOOP;
RETURN jsonb_build_object('victory',(s->'h'->>'hp')::numeric>0 AND (s->'f'->>'hp')::numeric<=0,'log',s->'log','maxHp',(h->>'max')::numeric::int,'enemyMaxHp',(f->>'max')::numeric::int,'rounds',(s->>'r')::int);
END $f$;

-- Gold and Experience reach the hero here, level-ups included.
CREATE OR REPLACE FUNCTION public.dawn_gain(c public.characters, p_gold integer, p_xp integer) RETURNS public.characters LANGUAGE plpgsql IMMUTABLE SET search_path TO 'public' AS $f$
BEGIN
c.gold:=least(2000000000::bigint,c.gold::bigint+p_gold)::int; c.xp:=c.xp+p_xp;
WHILE c.xp>=floor(40*power(c.level,1.4)) LOOP c.xp:=c.xp-floor(40*power(c.level,1.4)); c.level:=c.level+1; c.attribute_points:=c.attribute_points+5; IF c.level%5=0 THEN c.bloodstones:=c.bloodstones+2; END IF; END LOOP;
RETURN c;
END $f$;

CREATE OR REPLACE FUNCTION public.dawn_gear_bonus(p_level integer, p_tier integer) RETURNS integer LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $f$
 SELECT greatest(greatest(1,p_level)+1+p_tier*2,floor((greatest(1,p_level)+2)*(1+0.12*p_tier))::int) $f$;
-- Builds an item's attributes from its kind, level, rarity and enchantment.
CREATE OR REPLACE FUNCTION public.dawn_item_make(p_item jsonb, p_level integer, p_tier integer) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path TO 'public' AS $f$
DECLARE i jsonb:=p_item; e int:=coalesce((p_item->>'enchant')::int,0); st jsonb:='{}'; k text; v text;
BEGIN
i:=public.dawn_forge_item((i-'stats')||jsonb_build_object('level',p_level,'tier',p_tier,'rarity',(ARRAY['Common','Uncommon','Rare','Epic'])[p_tier+1],'bonus',public.dawn_gear_bonus(p_level,p_tier)));
FOR k,v IN SELECT * FROM jsonb_each_text(i->'stats') LOOP st:=st||jsonb_build_object(k,v::int+e*greatest(2,ceil(v::int*0.06)::int)); END LOOP;
RETURN i||jsonb_build_object('stats',st,'bonus',(st->>coalesce(i->>'stat','str'))::int);
END $f$;
-- A random piece of victory loot for this level; p_floor lifts the lowest rarity.
CREATE OR REPLACE FUNCTION public.dawn_loot(p_level integer, p_floor integer) RETURNS jsonb LANGUAGE plpgsql VOLATILE SET search_path TO 'public' AS $f$
DECLARE roll numeric:=random(); t int; i jsonb;
BEGIN
t:=greatest(p_floor,CASE WHEN p_level>=25 AND roll<0.03 THEN 3 WHEN p_level>=12 AND roll<0.12 THEN 2 WHEN p_level>=5 AND roll<0.35 THEN 1 ELSE 0 END);
SELECT definition INTO i FROM public.gear_catalog WHERE (definition->>'tier')::int=t AND ((definition->>'requiredLevel')::int<=p_level OR p_floor>=t) ORDER BY random() LIMIT 1;
IF i IS NULL THEN RETURN NULL; END IF;
RETURN public.dawn_item_make(i||jsonb_build_object('id',gen_random_uuid(),'equipped',false,'sell',floor(public.dawn_gold_scale(p_level)*30*(1+0.75*t))::int),p_level,t);
END $f$;

CREATE OR REPLACE FUNCTION public.dawn_combat() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE c public.characters; b jsonb; foe jsonb; st numeric; win bool; rxp int; rgold int; oldstones int; mul int:=CASE WHEN extract(dow FROM now() AT TIME ZONE 'UTC') IN (0,6) THEN 2 ELSE 1 END;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to fight.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND OR c.activity->>'type' IS DISTINCT FROM 'mission' THEN RAISE EXCEPTION 'This mission has already been completed.'; END IF;
IF (c.activity->>'ends')::timestamptz>now() THEN RAISE EXCEPTION 'Your mission is still underway.'; END IF;
IF c.activity ? 'stage' THEN
 st:=(c.activity->>'stage')::numeric;
 foe:=public.dawn_beast((1+2*st)::int,1.15,1.3,(st%5)::int);
ELSE
 foe:=public.dawn_beast(c.level,(ARRAY[0.75,0.9,1.05])[coalesce((c.activity->>'id')::int,1)],(ARRAY[0.75,0.9,1.0])[coalesce((c.activity->>'id')::int,1)],coalesce((c.activity->>'look')::int,(c.activity->>'monster')::int,0));
END IF;
b:=public.dawn_duel(public.dawn_fighter(c,(foe->>'level')::int),foe); win:=(b->>'victory')::bool;
rxp:=floor((c.activity->>'xp')::int*(CASE WHEN win THEN 1 ELSE 0.25 END)*(1+0.02*coalesce((c.talents->>'lore')::int,0)))::int*mul;
rgold:=CASE WHEN win THEN floor((c.activity->>'gold')::numeric*(1+0.02*coalesce((c.talents->>'greed')::int,0))*(1+coalesce((SELECT g.level FROM public.coven_members m JOIN public.covens g ON g.id=m.coven_id WHERE m.character_id=c.id),0)*0.02))::int*mul ELSE 0 END;
oldstones:=c.bloodstones; c:=public.dawn_gain(c,rgold,rxp); c.activity:=null; c.completed_missions:=c.completed_missions+1;
c.potion_buffs:=coalesce((SELECT jsonb_object_agg(key,jsonb_set(value,'{remaining}',to_jsonb(greatest(0,(value->>'remaining')::integer-1)))) FROM jsonb_each(c.potion_buffs)),'{}');
UPDATE public.characters SET gold=c.gold,xp=c.xp,level=c.level,attribute_points=c.attribute_points,bloodstones=c.bloodstones,activity=null,completed_missions=c.completed_missions,potion_buffs=c.potion_buffs WHERE id=c.id;
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'mission_result',rgold,c.bloodstones-oldstones);
SELECT * INTO c FROM public.characters WHERE id=c.id;
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result',b||jsonb_build_object('title',CASE WHEN win THEN 'Victory' ELSE 'Defeat' END,'gold',rgold,'fee',0,'xp',rxp));
END $f$;

CREATE OR REPLACE FUNCTION public.dawn_battle() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE response jsonb; c public.characters; item jsonb; monster int; stage int; mine int;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to fight.'; END IF;
SELECT coalesce((activity->>'monster')::int,(activity->>'look')::int,(activity->>'id')::int-1),(activity->>'stage')::int INTO monster,stage FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
response:=public.dawn_combat();
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF (response->'result'->>'victory')::boolean THEN
 IF stage IS NOT NULL THEN
  c.bloodstones:=c.bloodstones+(CASE WHEN c.catacomb_stage<=stage AND (stage+1)%10=0 THEN 5 ELSE 0 END); c.catacomb_stage:=greatest(c.catacomb_stage,stage+1);
 END IF;
 IF (stage IS NOT NULL OR random()<0.30+0.01*least(15,coalesce((c.talents->>'luck')::int,0))) AND jsonb_array_length(c.inventory)<10 THEN
  item:=public.dawn_loot(c.level,CASE WHEN (stage+1)%10=0 THEN 1 ELSE 0 END);
  IF item IS NOT NULL THEN c.inventory:=c.inventory||jsonb_build_array(item); response:=jsonb_set(response,'{result,loot}',item); END IF;
 END IF;
 UPDATE public.characters SET bloodstones=c.bloodstones,catacomb_stage=c.catacomb_stage,inventory=c.inventory WHERE id=c.id;
END IF;
response:=jsonb_set(response,'{result,monster}',to_jsonb(coalesce(monster,0)));
IF stage IS NOT NULL THEN response:=jsonb_set(response,'{result,stage}',to_jsonb(stage)); END IF;
RETURN jsonb_set(response,'{character}',to_jsonb(c));
END $f$;

CREATE OR REPLACE FUNCTION public.dawn_arena(p_opponent uuid, p_request uuid, p_bypass boolean DEFAULT false) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE c public.characters; o public.characters; existing public.arena_duels; b jsonb; win bool; reward int; rxp int; delta int; stones int; result jsonb; mul int:=CASE WHEN extract(dow FROM now() AT TIME ZONE 'UTC') IN (0,6) THEN 2 ELSE 1 END;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to duel.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid(); IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
IF p_opponent IS NULL OR p_opponent=c.id OR p_request IS NULL THEN RAISE EXCEPTION 'Choose another player.'; END IF;
PERFORM id FROM public.characters WHERE id IN(c.id,p_opponent) ORDER BY id FOR UPDATE;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid(); SELECT * INTO o FROM public.characters WHERE id=p_opponent;
IF o.id IS NULL THEN RAISE EXCEPTION 'This player is no longer available.'; END IF;
SELECT * INTO existing FROM public.arena_duels WHERE id=p_request;
IF FOUND THEN IF existing.challenger_id<>c.id THEN RAISE EXCEPTION 'Invalid duel request.'; END IF; RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result',existing.result); END IF;
IF c.activity IS NOT NULL THEN RAISE EXCEPTION 'Finish your current activity before a duel.'; END IF;
IF EXISTS(SELECT 1 FROM public.arena_duels WHERE challenger_id=c.id AND opponent_id=o.id AND created_at>now()-interval '24 hours') THEN RAISE EXCEPTION 'You may challenge this player again tomorrow.'; END IF;
stones:=c.bloodstones;
IF c.arena_ready_at>now() THEN IF NOT p_bypass THEN RAISE EXCEPTION 'The Arena cooldown is ten minutes.'; END IF; IF c.bloodstones<1 THEN RAISE EXCEPTION 'A cooldown bypass costs one Red Petal.'; END IF; c.bloodstones:=c.bloodstones-1; END IF;
b:=public.dawn_duel(public.dawn_fighter(c,o.level),public.dawn_fighter(o,c.level)); win:=(b->>'victory')::bool;
delta:=CASE WHEN win THEN 20 ELSE -10 END; reward:=CASE WHEN win THEN floor(public.dawn_gold_scale(c.level)*30)::int*mul ELSE 0 END; rxp:=(CASE WHEN win THEN c.level*8 ELSE c.level*2 END)*mul;
c.honor:=greatest(0,c.honor+delta); c.arena_ready_at:=now()+interval '10 minutes'; c:=public.dawn_gain(c,reward,rxp);
result:=b||jsonb_build_object('title',CASE WHEN win THEN 'Arena Victory' ELSE 'Arena Defeat' END,'gold',reward,'xp',rxp,'honor',delta,'opponent',jsonb_build_object('name',o.name,'class',o.class,'gender',o.gender,'race',o.race));
c.potion_buffs:=coalesce((SELECT jsonb_object_agg(key,jsonb_set(value,'{remaining}',to_jsonb(greatest(0,(value->>'remaining')::integer-1)))) FROM jsonb_each(c.potion_buffs)),'{}');
UPDATE public.characters SET gold=c.gold,xp=c.xp,level=c.level,attribute_points=c.attribute_points,honor=c.honor,arena_ready_at=c.arena_ready_at,bloodstones=c.bloodstones,potion_buffs=c.potion_buffs WHERE id=c.id;
INSERT INTO public.arena_duels(id,challenger_id,opponent_id,victory,honor_delta,gold_reward,result) VALUES(p_request,c.id,o.id,win,delta,reward,result);
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'arena_duel',reward,c.bloodstones-stones);
SELECT * INTO c FROM public.characters WHERE id=c.id; RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result',result);
END $f$;

-- What stands on one site of the world map: 0 chest, 1 mine, 2 camp, 3 lair, 4+ a roaming enemy, and its rank.
CREATE OR REPLACE FUNCTION public.dawn_site(fx integer, fy integer) RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $f$
 SELECT jsonb_build_object('kd',k,'rank',CASE WHEN k=0 THEN 0 WHEN k IN (1,2) THEN 2 WHEN k=3 THEN 4 WHEN h<=4 THEN 0 WHEN h<=7 THEN 1 WHEN h=8 THEN 2 WHEN (((fx+fy)%3)+3)%3=0 THEN 4 ELSE 3 END)
 FROM (SELECT (((fx*11+fy*17)%12)+12)%12 AS k,(((fx*7+fy*13)%10)+10)%10 AS h) q $f$;

-- Pays a won site or an opened chest. Internal: the callers hold the hero's lock.
CREATE OR REPLACE FUNCTION public.dawn_spoils(p_char uuid, fx integer, fy integer) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE c public.characters; k public.castles; site jsonb:=public.dawn_site(fx,fy); kd int:=(site->>'kd')::int; rnk int:=(site->>'rank')::int; cap int; lg numeric; lw int:=0; ls int:=0; lx numeric:=0; pet int:=0; dropc numeric; item jsonb; gem jsonb; gk text; mul int:=CASE WHEN extract(dow FROM now() AT TIME ZONE 'UTC') IN (0,6) THEN 2 ELSE 1 END; sc numeric; old int;
BEGIN
SELECT * INTO c FROM public.characters WHERE id=p_char FOR UPDATE; SELECT * INTO k FROM public.castles WHERE character_id=p_char FOR UPDATE;
cap:=300+400*coalesce((k.buildings->>'store')::int,0); sc:=public.dawn_gold_scale(c.level); old:=c.bloodstones;
IF kd=0 THEN lg:=40*sc; dropc:=0.5; IF random()<0.10 THEN pet:=1; END IF;
ELSIF kd=1 THEN lg:=108*sc; dropc:=0; ls:=20; lx:=12*c.level;
ELSIF kd=2 THEN lg:=72*sc; dropc:=0.15; lw:=20; lx:=12*c.level;
ELSIF kd=3 THEN lg:=216*sc; dropc:=0.8; lw:=20; ls:=20; pet:=1; lx:=40*c.level;
ELSE lg:=18*sc*(ARRAY[1,1.6,2.5,4,7])[rnk+1]; dropc:=(ARRAY[0.08,0.14,0.22,0.35,0.5])[rnk+1]; lw:=4+rnk*4; ls:=lw; lx:=c.level*(ARRAY[4,6,10,16,26])[rnk+1]; END IF;
lg:=floor(floor(lg)*(1+0.02*coalesce((c.talents->>'greed')::int,0)))*(CASE WHEN kd=0 THEN 1 ELSE mul END); lx:=floor(lx*(1+0.02*coalesce((c.talents->>'lore')::int,0)))*mul;
lw:=least(lw,greatest(0,cap-k.wood)); ls:=least(ls,greatest(0,cap-k.stone));
IF dropc>0 AND random()<dropc+0.01*least(15,coalesce((c.talents->>'luck')::int,0)) AND jsonb_array_length(c.inventory)<10 THEN item:=public.dawn_loot(c.level,CASE WHEN rnk=4 AND c.level>=5 THEN 1 ELSE 0 END); IF item IS NOT NULL THEN c.inventory:=c.inventory||jsonb_build_array(item); END IF; END IF;
IF c.level>=50 AND kd<>0 AND random()<(CASE WHEN rnk=4 THEN 0.6 WHEN rnk>=2 THEN 0.2 ELSE 0.05 END) THEN
 gk:=(ARRAY['ruby','topaz','sapphire','onyx','opal'])[1+least(4,floor(random()*5)::int)]; gem:=jsonb_build_object('kind',gk,'level',public.dawn_gem_base(c.level));
 c.gems:=jsonb_set(c.gems,ARRAY[gk||':'||(gem->>'level')],to_jsonb(coalesce((c.gems->>(gk||':'||(gem->>'level')))::int,0)+1));
END IF;
c.bloodstones:=c.bloodstones+pet; c:=public.dawn_gain(c,lg::int,lx::int);
UPDATE public.characters SET gold=c.gold,xp=c.xp,level=c.level,attribute_points=c.attribute_points,bloodstones=c.bloodstones,inventory=c.inventory,gems=c.gems WHERE id=c.id;
UPDATE public.castles SET wood=wood+lw,stone=stone+ls,foe_slain=foe_slain||to_jsonb(fx||':'||fy) WHERE character_id=c.id;
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'foefight',lg::int,c.bloodstones-old);
RETURN jsonb_build_object('gold',lg::int,'xp',lx::int,'wood',lw,'stone',ls,'petals',pet,'loot',item,'gem',gem);
END $f$;

CREATE OR REPLACE FUNCTION public.dawn_gem_base(p_level integer) RETURNS integer LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $f$ SELECT 1+greatest(0,p_level-50)/10 $f$;
CREATE OR REPLACE FUNCTION public.dawn_gem_bonus(p_level integer) RETURNS integer LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $f$ SELECT 9+6*p_level $f$;

CREATE OR REPLACE FUNCTION public.dawn_foe(p_action text, p_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE c public.characters; k public.castles; today date:=(now() AT TIME ZONE 'Europe/Athens')::date; fx int; fy int; req text; outcome jsonb; me jsonb;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
INSERT INTO public.castles(character_id) VALUES(c.id) ON CONFLICT DO NOTHING;
UPDATE public.castles SET foe_day=today,foe_fights=0,foe_slain='[]' WHERE character_id=c.id AND foe_day IS DISTINCT FROM today;
SELECT * INTO k FROM public.castles WHERE character_id=c.id FOR UPDATE;
IF p_action='foefight' THEN
 IF coalesce(p_payload->>'x','') !~ '^-?[0-9]{1,7}$' OR coalesce(p_payload->>'y','') !~ '^-?[0-9]{1,7}$' OR coalesce(length(p_payload->>'request'),99)>64 THEN RAISE EXCEPTION 'Choose a chest to open.'; END IF;
 fx:=(p_payload->>'x')::int; fy:=(p_payload->>'y')::int; req:=p_payload->>'request';
 IF k.foe_last->>'request'=req THEN outcome:=k.foe_last->'outcome';
 ELSE
  IF (public.dawn_site(fx,fy)->>'kd')::int<>0 THEN RAISE EXCEPTION 'That enemy must be fought blow by blow.'; END IF;
  IF k.foe_fights>=20 THEN RAISE EXCEPTION 'You have hunted twenty enemies today.'; END IF;
  IF k.foe_slain ? (fx||':'||fy) THEN RAISE EXCEPTION 'That chest is already empty.'; END IF;
  outcome:=public.dawn_spoils(c.id,fx,fy)||jsonb_build_object('won',true,'attack',0,'defence',0,'rank',0,'kind',0,'x',fx,'y',fy);
  UPDATE public.castles SET foe_fights=foe_fights+1,foe_last=jsonb_build_object('request',req,'outcome',outcome) WHERE character_id=c.id;
  SELECT * INTO c FROM public.characters WHERE id=c.id; SELECT * INTO k FROM public.castles WHERE character_id=c.id;
 END IF;
ELSIF p_action<>'foestate' THEN RAISE EXCEPTION 'Unknown hunt action.';
END IF;
me:=public.dawn_fighter(c,c.level);
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'castle',to_jsonb(k),'result',CASE WHEN outcome IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('foe',outcome) END,
 'foes',jsonb_build_object('left',greatest(0,20-k.foe_fights),'power',(me->>'atk')::numeric,'health',(me->>'max')::numeric,'slain',k.foe_slain));
END $f$;

-- Turn-by-turn battles: the world map and the Dawn Path. Each move names the round it answers, so a repeated request never plays twice.
CREATE OR REPLACE FUNCTION public.dawn_fight(p_action text, p_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE c public.characters; k public.castles; s jsonb; today date:=(now() AT TIME ZONE 'Europe/Athens')::date; fx int; fy int; site jsonb; kd int; rnk int; mv text; foe jsonb; spoils jsonb:='{}'; win bool; e int; stp int; boss bool; g int; x int; item jsonb; pet int; old int; gk text; gem jsonb; hh jsonb;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to fight.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
INSERT INTO public.castles(character_id) VALUES(c.id) ON CONFLICT DO NOTHING;
UPDATE public.castles SET foe_day=today,foe_fights=0,foe_slain='[]' WHERE character_id=c.id AND foe_day IS DISTINCT FROM today;
SELECT * INTO k FROM public.castles WHERE character_id=c.id FOR UPDATE;
s:=c.fight;
IF p_action='fightstart' THEN
 IF s IS NULL OR (s->>'done')::bool THEN
  IF p_payload->>'kind'='story' THEN
   stp:=c.story_step; boss:=stp%6=5; e:=1+floor(stp*1.6)::int;
   foe:=public.dawn_beast(e,CASE WHEN boss THEN 1.5 ELSE 0.95 END,CASE WHEN boss THEN 1.12 ELSE 0.95 END,CASE WHEN boss THEN stp/6 ELSE stp END);
   s:=jsonb_build_object('kind','story','step',stp,'boss',boss);
  ELSE
   IF coalesce(p_payload->>'x','') !~ '^-?[0-9]{1,7}$' OR coalesce(p_payload->>'y','') !~ '^-?[0-9]{1,7}$' THEN RAISE EXCEPTION 'Choose an enemy to fight.'; END IF;
   fx:=(p_payload->>'x')::int; fy:=(p_payload->>'y')::int; site:=public.dawn_site(fx,fy); kd:=(site->>'kd')::int; rnk:=(site->>'rank')::int;
   IF kd=0 THEN RAISE EXCEPTION 'Nobody guards this chest.'; END IF;
   IF k.foe_fights>=20 THEN RAISE EXCEPTION 'You have hunted twenty enemies today.'; END IF;
   IF k.foe_slain ? (fx||':'||fy) THEN RAISE EXCEPTION 'That enemy is already slain.'; END IF;
   UPDATE public.castles SET foe_fights=foe_fights+1 WHERE character_id=c.id; k.foe_fights:=k.foe_fights+1;
   foe:=public.dawn_beast(c.level,CASE WHEN kd=3 THEN 2.0 ELSE (ARRAY[0.8,1.0,1.2,1.4,1.7])[rnk+1] END,CASE WHEN kd=3 THEN 1.42 ELSE (ARRAY[0.85,1.05,1.3,1.5,1.5])[rnk+1] END,abs(fx*3+fy*5));
   s:=jsonb_build_object('kind','foe','x',fx,'y',fy,'site',kd,'rank',rnk,'boss',rnk=4);
  END IF;
  hh:=public.dawn_fighter(c,(foe->>'level')::int)||'{"draughts":1}'::jsonb;
  s:=s||jsonb_build_object('r',0,'h',hh,'f',foe,'log','[]'::jsonb,'fury',CASE WHEN (s->>'boss')::bool THEN 0.32 ELSE 0.24 END,'intent',CASE WHEN random()<0.25 THEN 'heavy' ELSE 'attack' END);
 END IF;
ELSIF p_action='fightturn' THEN
 IF s IS NULL THEN RAISE EXCEPTION 'No battle is under way.'; END IF;
 mv:=p_payload->>'move';
 IF mv IS NULL OR mv NOT IN ('strike','power','guard','draught','auto','flee') THEN RAISE EXCEPTION 'Unknown move.'; END IF;
 IF NOT coalesce((s->>'done')::bool,false) AND coalesce(p_payload->>'turn','')=s->>'r' THEN
  s:=s||'{"log":[]}';
  IF mv='flee' THEN s:=s||'{"fled":true}';
  ELSIF mv='auto' THEN
   WHILE (s->'h'->>'hp')::numeric>0 AND (s->'f'->>'hp')::numeric>0 AND (s->>'r')::int<60 LOOP s:=public.dawn_round(s,public.dawn_instinct(s)); END LOOP;
  ELSE
   IF mv='power' AND (s->'h'->>'cd')::int>1 THEN RAISE EXCEPTION 'Your power is not ready yet.'; END IF;
   IF mv='draught' AND coalesce((s->'h'->>'draughts')::int,0)<1 THEN RAISE EXCEPTION 'Your draught is already spent.'; END IF;
   s:=public.dawn_round(s,mv);
  END IF;
  IF (s->>'fled')::bool OR (s->'h'->>'hp')::numeric<=0 OR (s->'f'->>'hp')::numeric<=0 OR (s->>'r')::int>=60 THEN
   win:=(s->'h'->>'hp')::numeric>0 AND (s->'f'->>'hp')::numeric<=0 AND NOT coalesce((s->>'fled')::bool,false);
   c.potion_buffs:=coalesce((SELECT jsonb_object_agg(key,jsonb_set(value,'{remaining}',to_jsonb(greatest(0,(value->>'remaining')::integer-1)))) FROM jsonb_each(c.potion_buffs)),'{}');
   UPDATE public.characters SET potion_buffs=c.potion_buffs WHERE id=c.id;
   IF s->>'kind'='foe' THEN
    IF win THEN spoils:=public.dawn_spoils(c.id,(s->>'x')::int,(s->>'y')::int); END IF;
   ELSE
    stp:=(s->>'step')::int; g:=0; old:=c.bloodstones;
    IF win AND c.story_step=stp THEN
     e:=1+floor(stp*1.6)::int; boss:=stp%6=5; pet:=CASE WHEN boss THEN 8 ELSE 0 END;
     g:=floor((50+70*power(e::float8,0.7::float8))*(CASE WHEN boss THEN 2.5 ELSE 1 END)*(1+0.02*coalesce((c.talents->>'greed')::int,0)))::int; x:=floor(18*power(e::float8,1.4::float8)*(CASE WHEN boss THEN 1.8 ELSE 1 END)*(1+0.02*coalesce((c.talents->>'lore')::int,0)))::int;
     IF boss THEN
      c.hearts:=c.hearts+5; c.iron:=c.iron+6;
      IF jsonb_array_length(c.inventory)<10 THEN
       fx:=2206+((stp/6)%10)*3+floor(random()*3)::int; SELECT definition INTO item FROM public.gear_catalog WHERE catalog_id=fx;
       IF item IS NOT NULL THEN item:=public.dawn_item_make(item||jsonb_build_object('id',gen_random_uuid(),'equipped',false,'sell',floor(public.dawn_gold_scale(c.level)*100)::int),c.level,3); c.inventory:=c.inventory||jsonb_build_array(item); END IF;
      END IF;
      IF c.level>=50 THEN gk:=(ARRAY['ruby','topaz','sapphire','onyx','opal'])[1+least(4,floor(random()*5)::int)]; gem:=jsonb_build_object('kind',gk,'level',public.dawn_gem_base(c.level)+1); c.gems:=jsonb_set(c.gems,ARRAY[gk||':'||(gem->>'level')],to_jsonb(coalesce((c.gems->>(gk||':'||(gem->>'level')))::int,0)+1)); END IF;
     END IF;
     c.bloodstones:=c.bloodstones+pet; c:=public.dawn_gain(c,g,x); c.story_step:=stp+1;
     UPDATE public.characters SET gold=c.gold,xp=c.xp,level=c.level,attribute_points=c.attribute_points,bloodstones=c.bloodstones,hearts=c.hearts,iron=c.iron,gems=c.gems,inventory=c.inventory,story_step=c.story_step WHERE id=c.id;
     spoils:=jsonb_build_object('gold',g,'xp',x,'petals',pet,'hearts',CASE WHEN boss THEN 5 ELSE 0 END,'iron',CASE WHEN boss THEN 6 ELSE 0 END,'loot',item,'gem',gem);
    END IF;
    INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'story',g,c.bloodstones-old);
   END IF;
   s:=s||jsonb_build_object('done',true,'won',win,'spoils',spoils);
   SELECT * INTO c FROM public.characters WHERE id=c.id; SELECT * INTO k FROM public.castles WHERE character_id=c.id;
  END IF;
 END IF;
ELSIF p_action='fightclose' THEN IF (s->>'done')::bool THEN s:=NULL; END IF;
ELSE RAISE EXCEPTION 'Unknown battle action.';
END IF;
UPDATE public.characters SET fight=s WHERE id=c.id; c.fight:=s;
hh:=public.dawn_fighter(c,c.level);
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'castle',to_jsonb(k),'result','{}'::jsonb,'fight',s,'foes',jsonb_build_object('left',greatest(0,20-k.foe_fights),'power',(hh->>'atk')::numeric,'health',(hh->>'max')::numeric,'slain',k.foe_slain));
END $f$;

-- The Forge: break spare gear into Blood Iron, raise worn gear to the hero's level, or lift its rarity. Talents are bought here too.
CREATE OR REPLACE FUNCTION public.dawn_smith(p_action text, p_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE c public.characters; item jsonb; idx int; sl text; t int; cost int; fe int; bg int; bs int; made jsonb; tk text; n int; total int; spent int; result jsonb:='{}';
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
bg:=c.gold; bs:=c.bloodstones;
IF p_action='smithsalvage' THEN
 SELECT ordinality::int-1,value INTO idx,item FROM jsonb_array_elements(c.inventory) WITH ORDINALITY WHERE value->>'id'=p_payload->>'id';
 IF item IS NULL THEN RAISE EXCEPTION 'That piece is not in your backpack.'; END IF;
 t:=public.dawn_item_tier(item); fe:=(ARRAY[1,3,7,15])[t+1]; c.iron:=c.iron+fe; c.inventory:=c.inventory-idx; result:=jsonb_build_object('forge',jsonb_build_object('did','salvage','iron',fe,'name',item->>'name'));
ELSIF p_action IN ('smithreforge','smithtemper') THEN
 sl:=p_payload->>'slot'; item:=c.equipment->sl;
 IF item IS NULL THEN RAISE EXCEPTION 'Wear that piece first.'; END IF;
 t:=public.dawn_item_tier(item);
 IF p_action='smithreforge' THEN
  IF (item->>'level')::int>=c.level THEN RAISE EXCEPTION 'That piece already matches your level.'; END IF;
  cost:=floor(public.dawn_gold_scale(c.level)*60*(1+0.75*t))::int; fe:=2+2*t; made:=public.dawn_item_make(item,c.level,t);
 ELSE
  IF t>=3 THEN RAISE EXCEPTION 'Nothing stands above Epic.'; END IF;
  cost:=floor(public.dawn_gold_scale(c.level)*200*(t+1))::int; fe:=(ARRAY[12,30,70])[t+1]; made:=public.dawn_item_make(item,(item->>'level')::int,t+1);
 END IF;
 IF c.iron<fe THEN RAISE EXCEPTION 'Not enough Blood Iron. Break spare gear at the Forge.'; END IF;
 IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
 c.iron:=c.iron-fe; c.gold:=c.gold-cost;
 c.attributes:=public.dawn_apply_item(public.dawn_apply_item(c.attributes,item,-1),made,1); c.equipment:=jsonb_set(c.equipment,ARRAY[sl],made);
 result:=jsonb_build_object('forge',jsonb_build_object('did',substr(p_action,6),'name',item->>'name'));
ELSIF p_action='talent' THEN
 tk:=p_payload->>'key'; IF tk IS NULL OR tk NOT IN ('fury','edge','might','blood','stone','heart','greed','lore','luck') THEN RAISE EXCEPTION 'Unknown talent.'; END IF;
 total:=c.level/2+c.story_step/6+c.oath_total/20; SELECT coalesce(sum(value::int),0) INTO spent FROM jsonb_each_text(c.talents);
 IF spent>=total THEN RAISE EXCEPTION 'No talent points are left.'; END IF;
 n:=coalesce((c.talents->>tk)::int,0); IF n>=(CASE tk WHEN 'edge' THEN 15 WHEN 'stone' THEN 20 WHEN 'heart' THEN 10 WHEN 'luck' THEN 15 ELSE 100000 END) THEN RAISE EXCEPTION 'This talent is complete.'; END IF;
 c.talents:=c.talents||jsonb_build_object(tk,n+1);
ELSIF p_action='talentreset' THEN
 IF c.talents='{}'::jsonb THEN RAISE EXCEPTION 'Nothing to forget.'; END IF; IF c.bloodstones<5 THEN RAISE EXCEPTION 'Not enough Petals.'; END IF; c.bloodstones:=c.bloodstones-5; c.talents:='{}';
ELSE RAISE EXCEPTION 'Unknown action.';
END IF;
UPDATE public.characters SET gold=c.gold,bloodstones=c.bloodstones,iron=c.iron,inventory=c.inventory,equipment=c.equipment,attributes=c.attributes,talents=c.talents WHERE id=c.id;
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,p_action,c.gold-bg,c.bloodstones-bs);
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result',result);
END $f$;
CREATE OR REPLACE FUNCTION public.dawn_item_tier(i jsonb) RETURNS integer LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $f$
 SELECT least(3,greatest(0,coalesce((i->>'tier')::int,CASE i->>'rarity' WHEN 'Uncommon' THEN 1 WHEN 'Rare' THEN 2 WHEN 'Epic' THEN 3 WHEN 'Legendary' THEN 3 ELSE 0 END))) $f$;

-- Blood Oaths: four tasks a day and three a week, counted from the hero's own records.
CREATE OR REPLACE FUNCTION public.dawn_oath_list() RETURNS TABLE(scope text, okey text, act text, goal integer) LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $f$
 VALUES ('day','contracts','mission_result',3),('day','hunts','foefight',5),('day','training','attribute',5),('day','fate','wheel',1),('day','path','story',2),('day','depths','hunt',1),('day','potion','potionbuy',1),('day','market','gearbuy',1),('day','salvage','smithsalvage',2),
 ('week','contracts','mission_result',20),('week','hunts','foefight',40),('week','training','attribute',40),('week','path','story',12),('week','depths','hunt',6) $f$;
CREATE OR REPLACE FUNCTION public.dawn_oath(p_action text, p_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE c public.characters; d date:=(now() AT TIME ZONE 'Europe/Athens')::date; wk date; o jsonb; sc text; ky text; list jsonb; row_ jsonb; g int:=0; x int:=0; pet int:=0; hrt int:=0; fe int:=0; done int; need int; bg int; bs int; result jsonb:='{}'; mark text;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
bg:=c.gold; bs:=c.bloodstones; wk:=date_trunc('week',d)::date; o:=coalesce(c.oaths,'{}');
IF o->>'day' IS DISTINCT FROM d::text THEN o:=o||jsonb_build_object('day',d::text,'dc','[]'::jsonb); END IF;
IF o->>'week' IS DISTINCT FROM wk::text THEN o:=o||jsonb_build_object('week',wk::text,'wc','[]'::jsonb); END IF;
SELECT coalesce(jsonb_agg(jsonb_build_object('scope',q.scope,'key',q.okey,'goal',q.goal,'have',least(q.goal,q.have),'claimed',(CASE q.scope WHEN 'day' THEN o->'dc' ELSE o->'wc' END) ? q.okey) ORDER BY q.scope,q.rn),'[]') INTO list FROM (
 SELECT l.*,(SELECT count(*)::int FROM public.transactions t WHERE t.character_id=c.id AND t.action=l.act AND t.created_at>=((CASE l.scope WHEN 'day' THEN d ELSE wk END)::timestamp AT TIME ZONE 'Europe/Athens')) AS have
 FROM (SELECT z.*,row_number() OVER (PARTITION BY z.scope ORDER BY md5(z.okey||(CASE z.scope WHEN 'day' THEN d ELSE wk END)::text)) AS rn FROM public.dawn_oath_list() z) l WHERE l.rn<=(CASE l.scope WHEN 'day' THEN 4 ELSE 3 END)) q;
IF p_action='oathclaim' THEN
 sc:=p_payload->>'scope'; ky:=p_payload->>'key'; IF sc IS NULL OR sc NOT IN ('day','week') THEN RAISE EXCEPTION 'Unknown oath.'; END IF; mark:=CASE sc WHEN 'day' THEN 'dc' ELSE 'wc' END;
 IF (o->mark) ? ky THEN RAISE EXCEPTION 'That reward is already yours.'; END IF;
 SELECT count(*) FILTER (WHERE (v->>'claimed')::bool),count(*) INTO done,need FROM jsonb_array_elements(list) v WHERE v->>'scope'=sc;
 IF ky='chest' THEN
  IF done<need THEN RAISE EXCEPTION 'Fulfil every oath first.'; END IF;
  IF sc='day' THEN pet:=3; hrt:=4; fe:=2; ELSE pet:=12; hrt:=12; fe:=10; END IF;
 ELSE
  SELECT v INTO row_ FROM jsonb_array_elements(list) v WHERE v->>'scope'=sc AND v->>'key'=ky;
  IF row_ IS NULL THEN RAISE EXCEPTION 'Unknown oath.'; END IF;
  IF (row_->>'have')::int<(row_->>'goal')::int THEN RAISE EXCEPTION 'That oath is not fulfilled yet.'; END IF;
  IF sc='day' THEN g:=floor(public.dawn_gold_scale(c.level)*50)::int; x:=c.level*14+6; c.oath_total:=c.oath_total+1; ELSE g:=floor(public.dawn_gold_scale(c.level)*300)::int; x:=c.level*70+30; c.oath_total:=c.oath_total+3; END IF;
 END IF;
 o:=o||jsonb_build_object(mark,(o->mark)||to_jsonb(ky));
 SELECT jsonb_agg(CASE WHEN v->>'scope'=sc AND v->>'key'=ky THEN v||'{"claimed":true}' ELSE v END) INTO list FROM jsonb_array_elements(list) v;
 c.bloodstones:=c.bloodstones+pet; c.hearts:=c.hearts+hrt; c.iron:=c.iron+fe; c:=public.dawn_gain(c,g,x);
 INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'oathclaim',c.gold-bg,c.bloodstones-bs);
 result:=jsonb_build_object('oath',jsonb_build_object('gold',g,'xp',x,'petals',pet,'hearts',hrt,'iron',fe));
ELSIF p_action<>'oathstate' THEN RAISE EXCEPTION 'Unknown action.';
END IF;
UPDATE public.characters SET gold=c.gold,xp=c.xp,level=c.level,attribute_points=c.attribute_points,bloodstones=c.bloodstones,hearts=c.hearts,iron=c.iron,oaths=o,oath_total=c.oath_total WHERE id=c.id; c.oaths:=o;
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result',result,'oaths',jsonb_build_object('list',list,'day',(o->'dc') ? 'chest','week',(o->'wc') ? 'chest','total',c.oath_total,'dayEnds',((d+1)::timestamp AT TIME ZONE 'Europe/Athens'),'weekEnds',((wk+7)::timestamp AT TIME ZONE 'Europe/Athens')));
END $f$;

CREATE OR REPLACE FUNCTION public.dawn_core(p_action text, p_payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c public.characters; grp text[]; s text; lean numeric; ticks int; cost int; k text; p int; mins int; mult int; gm int; title text; oldgold int; oldstones int; rxp int:=0; rgold int:=0; result jsonb:='{}';
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
IF p_action='create' THEN
 INSERT INTO public.characters(user_id,name,race,class,gender,bloodstones) VALUES(auth.uid(),p_payload->>'name',p_payload->>'race',p_payload->>'class',p_payload->>'gender',15) RETURNING * INTO c;
 RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now());
END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RETURN jsonb_build_object('character',null,'serverTime',now()); END IF;
oldgold:=c.gold; oldstones:=c.bloodstones;
ticks:=greatest(0,floor(extract(epoch FROM now()-c.energy_updated_at)/300)::int);
IF c.energy_date IS DISTINCT FROM (now() AT TIME ZONE 'Europe/Athens')::date THEN c.energy_date:=(now() AT TIME ZONE 'Europe/Athens')::date; c.blood_energy:=100; c.energy_updated_at:=now(); ticks:=0; END IF;
IF c.blood_energy=100 THEN c.energy_updated_at:=now(); ELSIF ticks>0 THEN c.blood_energy:=least(100,c.blood_energy+ticks); c.energy_updated_at:=c.energy_updated_at+ticks*interval '5 minutes'; END IF;
IF p_action='mission' THEN
 IF c.activity IS NOT NULL THEN RAISE EXCEPTION 'Finish your current activity first.'; END IF;
 p:=(p_payload->>'id')::int;
 IF p NOT IN (1,2,3) THEN RAISE EXCEPTION 'Unknown mission.'; END IF;
 lean:=CASE p_payload->>'lean' WHEN 'gold' THEN 1.5 WHEN 'xp' THEN 0.6 ELSE 1 END; mins:=p*5; mult:=CASE p WHEN 1 THEN 12 WHEN 2 THEN 20 ELSE 32 END; gm:=CASE p WHEN 1 THEN 6 WHEN 2 THEN 11 ELSE 17 END;
 title:=CASE WHEN p_payload->>'name' ~ '^[A-Za-z’ -]{3,60}$' THEN p_payload->>'name' WHEN p=1 THEN 'Hunt the Inquisition Scout' WHEN p=2 THEN 'Clear the Forgotten Crypt' ELSE 'Raid the Alchemist’s Carriage' END;
 IF c.blood_energy<mins THEN RAISE EXCEPTION 'Not enough Blood Energy.'; END IF;
 c.blood_energy:=c.blood_energy-mins; c.activity:=jsonb_build_object('type','mission','name',title,'id',p,'look',CASE WHEN p_payload->>'look' ~ '^[0-9]{1,2}$' AND (p_payload->>'look')::int<36 THEN (p_payload->>'look')::int ELSE p-1 END,'ends',now()+mins*interval '1 minute','xp',floor(c.level*mult*(CASE lean WHEN 1.5 THEN 0.6 WHEN 0.6 THEN 1.5 ELSE 1 END))::int,'gold',20+floor(public.dawn_gold_scale(c.level)*gm*5*lean*(CASE WHEN c.race='Human' THEN 1.08 ELSE 1 END)));
ELSIF p_action='instant' THEN
 IF c.activity->>'type' IS DISTINCT FROM 'mission' THEN RAISE EXCEPTION 'No mission is active.'; END IF;
 cost:=greatest(0,ceil(extract(epoch FROM (c.activity->>'ends')::timestamptz-now())/300)::int);
 IF c.hearts<cost THEN RAISE EXCEPTION 'Not enough Hearts.'; END IF;
 UPDATE public.characters SET hearts=hearts-cost WHERE id=c.id; c.hearts:=c.hearts-cost; c.activity:=jsonb_set(c.activity,'{ends}',to_jsonb(now()));
ELSIF p_action='watch' THEN
 IF c.activity IS NOT NULL THEN RAISE EXCEPTION 'Finish your current activity first.'; END IF;
 IF coalesce(p_payload->>'hours','') !~ '^(10|[1-9])$' THEN RAISE EXCEPTION 'Choose 1 to 10 whole hours.'; END IF; p:=(p_payload->>'hours')::int; IF coalesce(p_payload->>'post','watch') NOT IN ('watch','toilet') THEN RAISE EXCEPTION 'Unknown guard post.'; END IF;
 c.activity:=jsonb_build_object('type','watch','name',CASE WHEN p_payload->>'post'='toilet' THEN 'Guarding the Inn toilet' ELSE 'The Night Watch' END,'ends',now()+p*interval '1 hour','gold',floor(public.dawn_gold_scale(c.level)*35*p)::int);
ELSIF p_action='cancel' THEN
 IF c.activity->>'type' IS DISTINCT FROM 'watch' THEN RAISE EXCEPTION 'Only a watch shift can be abandoned.'; END IF; c.activity:=null;
ELSIF p_action='complete' THEN
 IF c.activity IS NULL THEN RAISE EXCEPTION 'Already collected.'; END IF;
 IF (c.activity->>'ends')::timestamptz>now() THEN RAISE EXCEPTION 'This activity is not finished.'; END IF;
 IF c.activity->>'type'='mission' THEN RAISE EXCEPTION 'Use battle completion for missions.'; END IF;
 rgold:=(c.activity->>'gold')::int; result:=jsonb_build_object('title','Shift complete','gold',rgold,'xp',0); c.activity:=null;
ELSIF p_action='attribute' THEN
 k:=p_payload->>'attribute'; grp:=public.dawn_attribute_group(k); IF grp IS NULL THEN RAISE EXCEPTION 'Unknown attribute.'; END IF;
 p:=coalesce((c.bought->>grp[1])::int,0); cost:=least(100000000,floor(10+2*p+0.06*power(p::float8,2.3::float8)))::int;
 IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
 c.gold:=c.gold-cost;
 FOREACH s IN ARRAY grp LOOP c.attributes:=jsonb_set(c.attributes,ARRAY[s],to_jsonb(coalesce((c.attributes->>s)::int,10)+1)); c.bought:=jsonb_set(c.bought,ARRAY[s],to_jsonb(coalesce((c.bought->>s)::int,0)+1)); END LOOP;
ELSIF p_action<>'state' THEN RAISE EXCEPTION 'Unknown action.';
END IF;
c.gold:=c.gold+rgold; c.xp:=c.xp+rxp;
UPDATE public.characters SET gold=c.gold,bloodstones=c.bloodstones,blood_energy=c.blood_energy,energy_updated_at=c.energy_updated_at,energy_date=c.energy_date,attributes=c.attributes,bought=c.bought,activity=c.activity WHERE id=c.id;
IF p_action<>'state' THEN INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,p_action,c.gold-oldgold,c.bloodstones-oldstones); END IF;
RETURN jsonb_build_object('character',to_jsonb(c),'result',result,'serverTime',now());
EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'That name is taken, or you already have a character.';
END; $function$;
CREATE OR REPLACE FUNCTION public.dawn_expand(p_action text, p_payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ DECLARE c public.characters; response jsonb; item jsonb; idx int; cost int; k text; rarity text; beforegold int; BEGIN
IF p_action='gamble' THEN RETURN public.dawn_guess(p_payload);END IF; IF p_action='hunt' THEN RETURN public.dawn_catacomb(p_payload);END IF; IF p_action IN ('potionbuy','potionuse') THEN RETURN public.dawn_potion(p_action,p_payload);END IF; IF p_action LIKE 'guild%' OR p_action LIKE 'mail%' OR p_action LIKE 'friend%' THEN RETURN public.dawn_social(p_action,p_payload);END IF; IF p_action IN ('buy','magicbuy','refresh') THEN RAISE EXCEPTION 'Visit the class equipment collection.'; END IF; IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
IF p_action NOT IN ('magicbuy','hunt') THEN
response:=public.dawn_game(p_action,p_payload);
IF p_action='create' THEN
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
c.attributes:='{"str":10,"agi":10,"mag":10,"vit":10,"lck":10,"wis":10,"pre":10,"spd":10,"arm":10,"res":10,"pen":10,"lee":10}'::jsonb || CASE c.class WHEN 'Bloodwarrior' THEN '{"str":14,"vit":13,"arm":12}'::jsonb WHEN 'Necromancer' THEN '{"mag":14,"wis":13,"lee":12}'::jsonb WHEN 'Plague Bringer' THEN '{"mag":13,"wis":14,"res":12}'::jsonb WHEN 'MageKnight' THEN '{"str":14,"mag":13,"arm":12}'::jsonb ELSE '{"agi":14,"spd":13,"pre":12}'::jsonb END;
c.bought:='{"str":0,"agi":0,"mag":0,"vit":0,"lck":0,"wis":0,"pre":0,"spd":0,"arm":0,"res":0,"pen":0,"lee":0}'; UPDATE public.characters SET attributes=c.attributes,bought=c.bought WHERE id=c.id; response:=jsonb_set(response,'{character}',to_jsonb(c)); END IF; RETURN response;
END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
beforegold:=c.gold; idx:=(p_payload->>'slot')::int; IF idx IS NULL OR idx NOT BETWEEN 0 AND 35 THEN RAISE EXCEPTION 'Unknown selection.'; END IF;
IF p_action='magicbuy' THEN
IF jsonb_array_length(c.inventory)>=10 THEN RAISE EXCEPTION 'Your backpack is full.'; END IF;
IF idx>5 THEN RAISE EXCEPTION 'Unknown selection.'; END IF; cost:=c.level*(40+idx*20); IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
k:=(ARRAY['mag','wis','res','lee','vit','lck'])[idx+1]; rarity:=CASE WHEN idx=5 THEN 'Legendary' WHEN idx>=3 THEN 'Epic' WHEN idx>=1 THEN 'Rare' ELSE 'Uncommon' END;
item:=jsonb_build_object('id',gen_random_uuid(),'name',(ARRAY['Soulglass Staff','Whispering Grimoire','Ward of Thorns','Sanguine Charm','Revenant Seal','Fatebound Relic'])[idx+1],'rarity',rarity,'slot',(ARRAY['Main Hand','Off-Hand / Relic','Amulet','Ring','Head','Boots'])[idx+1],'stat',k,'level',c.level,'bonus',c.level+idx+2,'equipped',false,'sell',floor(cost*0.3)); c.inventory:=c.inventory||jsonb_build_array(item); c.gold:=c.gold-cost;
ELSE
IF c.level < 1+(idx/3)*3 THEN RAISE EXCEPTION 'Your level is too low for this enemy.'; END IF; IF c.activity IS NOT NULL THEN RAISE EXCEPTION 'Finish your current activity first.'; END IF;
IF c.blood_energy<5+idx/3 THEN RAISE EXCEPTION 'Not enough Blood Energy.'; END IF;
c.blood_energy:=c.blood_energy-5-idx/3; c.activity:=jsonb_build_object('type','mission','id',2,'monster',idx,'name',(ARRAY['Inquisition Scout','Crypt Wraith','Vampire Raider','Plague Ghoul','Grave Knight','Abyssal Demon','Stone Gargoyle','Mourning Banshee','Bone Bishop','Blackwood Werewolf','Thorn Witch','Crimson Executioner','Mire Horror','Vampire Revenant','Widow Queen','Frostbound Soldier','Bone Serpent','Elder Demon','Crimson Gargoyle','Veiled Countess','Plague Surgeon','Wolfbound Knight','Thorn Revenant','Ashlord','Grave Hound','Hollow Nun','Cursed Scarecrow','Drowned Sailor','Carrion Harpy','Night Hag','Rotting Ogre','Iron Maiden','Lich Scholar','Blood Baron','Bat Swarm','Dawnbreaker Seraph'])[idx+1],'ends',now()+(300+idx*45)*interval '1 second','xp',c.level*(6+idx/2),'gold',floor(c.level*(20+idx*4)*(CASE WHEN c.race='Human' THEN 1.03 ELSE 1 END))); END IF;
UPDATE public.characters SET gold=c.gold,inventory=c.inventory,blood_energy=c.blood_energy,activity=c.activity WHERE id=c.id;
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,p_action,c.gold-beforegold,0); RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result','{}'::jsonb); END; $function$;
CREATE OR REPLACE FUNCTION public.dawn_catacomb(p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c public.characters; s int; e int;
names text[]:=ARRAY['Inquisition Scout','Crypt Wraith','Vampire Raider','Plague Ghoul','Grave Knight','Abyssal Demon','Stone Gargoyle','Mourning Banshee','Bone Bishop','Blackwood Werewolf','Thorn Witch','Crimson Executioner','Mire Horror','Vampire Revenant','Widow Queen','Frostbound Soldier','Bone Serpent','Elder Demon','Crimson Gargoyle','Veiled Countess','Plague Surgeon','Wolfbound Knight','Thorn Revenant','Ashlord','Grave Hound','Hollow Nun','Cursed Scarecrow','Drowned Sailor','Carrion Harpy','Night Hag','Rotting Ogre','Iron Maiden','Lich Scholar','Blood Baron','Bat Swarm','Dawnbreaker Seraph'];
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
s:=c.catacomb_stage;
IF (p_payload->>'slot') IS NULL OR (p_payload->>'slot')::numeric<>s THEN RAISE EXCEPTION 'That enemy is not next on your path.'; END IF;
IF s>=100000 THEN RAISE EXCEPTION 'The Catacombs go no deeper.'; END IF;
IF c.activity IS NOT NULL THEN RAISE EXCEPTION 'Finish your current activity first.'; END IF;
IF c.blood_energy<10 THEN RAISE EXCEPTION 'Not enough Blood Energy.'; END IF;
e:=1+2*s;
c.blood_energy:=c.blood_energy-10;
c.activity:=jsonb_build_object('type','mission','id',2,'monster',s%36,'stage',s,'name',names[s%36+1]||CASE WHEN s>=36 THEN ' · Depth '||(s/36+1) ELSE '' END,'started',now(),'ends',now()+least(300,60+s*10)*interval '1 second','xp',floor(20*power(e::float8,1.4::float8))::int,'gold',floor((40+60*power(e::float8,0.7::float8))*(CASE WHEN c.race='Human' THEN 1.08 ELSE 1 END))::int);
UPDATE public.characters SET blood_energy=c.blood_energy,activity=c.activity WHERE id=c.id;
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'hunt',0,0);
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result','{}'::jsonb);
END $function$;
CREATE OR REPLACE FUNCTION public.dawn_loadout(p_action text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c public.characters; item jsonb; olditem jsonb; idx integer; target text; stat text; slots text[]:=ARRAY['Head','Chest','Gloves','Boots','Main Hand','Off-Hand / Relic','Amulet','Ring','Talisman','Cloak']; beforegold integer; cost integer; rarity text; name text; artkey text; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to manage equipment.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF; beforegold:=c.gold;
IF p_action='gearbuy' THEN
idx:=(p_payload->>'slot')::integer;
SELECT definition INTO item FROM public.gear_catalog WHERE catalog_id=idx;
IF item IS NULL THEN RAISE EXCEPTION 'Unknown equipment.'; END IF;

IF coalesce((item->>'tier')::integer,0)>=2 AND c.level<30 THEN RAISE EXCEPTION 'Rare and Epic equipment reaches the shops at level 30.'; END IF;
IF jsonb_array_length(c.inventory)>=10 THEN RAISE EXCEPTION 'Your backpack is full.'; END IF;
IF p_payload ? 'epoch' AND (p_payload->>'epoch')::bigint<>floor(extract(epoch FROM now())/1800)::bigint THEN RAISE EXCEPTION 'The shop has refreshed. Select from the new stock.'; END IF;
IF c.shop_epoch<>floor(extract(epoch FROM now())/1800)::bigint THEN c.shop_epoch:=floor(extract(epoch FROM now())/1800)::bigint;c.shop_sold:='[]';c.shop_reroll:=0; END IF; IF p_payload ? 'reroll' AND (p_payload->>'reroll')::integer<>c.shop_reroll THEN RAISE EXCEPTION 'The shop has refreshed. Select from the new stock.'; END IF; IF NOT public.dawn_shop_available(idx,floor(extract(epoch FROM now())/1800)::bigint+c.shop_reroll) THEN RAISE EXCEPTION 'This equipment is not in the current shop rotation.'; END IF;
IF c.shop_epoch<>floor(extract(epoch FROM now())/1800)::bigint THEN c.shop_epoch:=floor(extract(epoch FROM now())/1800)::bigint;c.shop_sold:='[]'; END IF;
IF c.shop_sold @> jsonb_build_array(idx) THEN RAISE EXCEPTION 'This item restocks at the next thirty-minute rotation.'; END IF;
cost:=floor(public.dawn_gold_scale(c.level)*(90+(idx%10)*15)*(1+(item->>'tier')::numeric*0.75));
IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
IF c.bloodstones<public.dawn_shop_petals(idx,floor(extract(epoch FROM now())/1800)::bigint+c.shop_reroll,coalesce((item->>'tier')::integer,0)) THEN RAISE EXCEPTION 'Not enough Petals.'; END IF;
c.bloodstones:=c.bloodstones-public.dawn_shop_petals(idx,floor(extract(epoch FROM now())/1800)::bigint+c.shop_reroll,coalesce((item->>'tier')::integer,0));
rarity:=(ARRAY['Common','Uncommon','Rare','Epic'])[(item->>'tier')::integer+1];
item:=item||jsonb_build_object('id',gen_random_uuid(),'rarity',rarity,'level',c.level,'equipped',false,'sell',floor(cost*0.25)); item:=public.dawn_item_make(item,c.level,(item->>'tier')::integer);
c.inventory:=c.inventory||jsonb_build_array(item);c.gold:=c.gold-cost;c.shop_sold:=c.shop_sold||jsonb_build_array(idx);
ELSIF p_action='shopship' THEN IF c.shop_epoch<>floor(extract(epoch FROM now())/1800)::bigint THEN c.shop_epoch:=floor(extract(epoch FROM now())/1800)::bigint;c.shop_reroll:=0; END IF; IF c.bloodstones<1 THEN RAISE EXCEPTION 'A new shipment costs 1 Petal.'; END IF; c.bloodstones:=c.bloodstones-1;c.shop_reroll:=c.shop_reroll+1;c.shop_sold:='[]';
ELSIF p_action='equip' THEN
SELECT ordinality::integer-1,value INTO idx,item FROM jsonb_array_elements(c.inventory) WITH ORDINALITY WHERE value->>'id'=p_payload->>'id';
IF item IS NULL THEN
 SELECT key,value INTO target,item FROM jsonb_each(c.equipment) WHERE value->>'id'=p_payload->>'id';
 IF item IS NULL THEN RAISE EXCEPTION 'This item is not owned by your character.'; END IF;
 IF jsonb_array_length(c.inventory)>=10 THEN RAISE EXCEPTION 'Make room in your backpack to unequip.'; END IF;
 c.attributes:=public.dawn_apply_item(c.attributes,item,-1);c.inventory:=c.inventory||jsonb_build_array(jsonb_set(item,'{equipped}','false'));c.equipment:=c.equipment-target;
ELSE
 target:=coalesce(p_payload->>'target',item->>'slot'); IF NOT(target=ANY(slots)) THEN RAISE EXCEPTION 'Unknown equipment position.'; END IF;
 IF target IS DISTINCT FROM item->>'slot' THEN RAISE EXCEPTION 'That item does not fit this position.'; END IF;
  IF (item->>'level')::integer>c.level THEN RAISE EXCEPTION 'Your level is too low.'; END IF;
 olditem:=c.equipment->target;
 c.inventory:=c.inventory-idx;
 IF olditem IS NOT NULL THEN
 c.attributes:=public.dawn_apply_item(c.attributes,olditem,-1);c.inventory:=c.inventory||jsonb_build_array(jsonb_set(olditem,'{equipped}','false'));
 END IF;
 c.attributes:=public.dawn_apply_item(c.attributes,item,1);c.equipment:=jsonb_set(c.equipment,ARRAY[target],jsonb_set(item,'{equipped}','true'));
END IF;
ELSIF p_action='sell' THEN
SELECT ordinality::integer-1,value INTO idx,item FROM jsonb_array_elements(c.inventory) WITH ORDINALITY WHERE value->>'id'=p_payload->>'id';
IF item IS NULL THEN RAISE EXCEPTION 'Unequip this item before selling it.'; END IF;
IF coalesce((p_payload->>'confirmed')::boolean,false)=false THEN RAISE EXCEPTION 'Confirm the sale first.'; END IF;
c.gold:=c.gold+(item->>'sell')::integer;c.inventory:=c.inventory-idx;
ELSE RAISE EXCEPTION 'Unknown equipment action.'; END IF;
UPDATE public.characters SET shop_reroll=c.shop_reroll,bloodstones=c.bloodstones,shop_epoch=c.shop_epoch,shop_date=c.shop_date,shop_sold=c.shop_sold,inventory=c.inventory,equipment=c.equipment,attributes=c.attributes,gold=c.gold WHERE id=c.id;
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,p_action,c.gold-beforegold,CASE WHEN p_action='shopship' THEN -1 ELSE 0 END);
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result','{}'::jsonb); END; $function$;
CREATE OR REPLACE FUNCTION public.dawn_potion(p_action text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ DECLARE c public.characters;k text;cost integer;qty integer;buff jsonb;BEGIN IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first.';END IF;SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.';END IF;k:=p_payload->>'stat';IF k IS NULL OR k NOT IN('str','mag','agi','vit') THEN RAISE EXCEPTION 'Unknown potion.';END IF;qty:=coalesce((c.potion_inventory->>k)::integer,0);IF p_action='potionbuy' THEN cost:=floor(public.dawn_gold_scale(c.level)*70)::int;IF qty>=5 THEN RAISE EXCEPTION 'You can carry five of each potion.';END IF;IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.';END IF;c.gold:=c.gold-cost;c.potion_inventory:=jsonb_set(c.potion_inventory,ARRAY[k],to_jsonb(qty+1));INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'potionbuy',-cost,0);ELSIF p_action='potionuse' THEN IF qty<1 THEN RAISE EXCEPTION 'Buy this potion first.';END IF;IF c.activity IS NOT NULL THEN RAISE EXCEPTION 'Drink potions before starting an activity.';END IF;IF coalesce((c.potion_buffs->k->>'remaining')::integer,0)>0 THEN RAISE EXCEPTION 'This potion is already active.';END IF;IF (SELECT count(*) FROM jsonb_each(c.potion_buffs) WHERE (value->>'remaining')::integer>0)>=3 THEN RAISE EXCEPTION 'Only three potion effects can be active.';END IF;c.potion_inventory:=jsonb_set(c.potion_inventory,ARRAY[k],to_jsonb(qty-1));buff:=jsonb_build_object('bonus',greatest(3,c.level*2),'remaining',3);c.potion_buffs:=jsonb_set(c.potion_buffs,ARRAY[k],buff);ELSE RAISE EXCEPTION 'Unknown potion action.';END IF;UPDATE public.characters SET gold=c.gold,potion_inventory=c.potion_inventory,potion_buffs=c.potion_buffs WHERE id=c.id;RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now());END $function$;
CREATE OR REPLACE FUNCTION public.dawn_shop_available(p_catalog integer, p_epoch bigint)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$ SELECT p_catalog BETWEEN 0 AND 2235 AND mod(p_catalog%10+p_epoch,2)=0 $function$;
CREATE OR REPLACE FUNCTION public.dawn_arcane(p_action text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c public.characters; today date:=(now() AT TIME ZONE 'utc')::date; kind text; lvl int; base int; key text; have int; cost int; slot text; old jsonb; s text; v text; delta int; n int; pw int; item jsonb; st jsonb; beforegold int; beforestones int; result jsonb:='{}'::jsonb;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
beforegold:=c.gold; beforestones:=c.bloodstones;
IF c.gem_day IS DISTINCT FROM today THEN c.gem_day:=today; c.gem_digs:=0; END IF;
base:=public.dawn_gem_base(c.level);
IF p_action='rite' THEN RAISE EXCEPTION 'The Dark Altar has been torn down.'; END IF;
IF p_action LIKE 'gem%' AND c.level<50 THEN RAISE EXCEPTION 'The Gemwright opens his mine at level 50.'; END IF;
IF p_action IN ('gembuy','gemfuse','gemsocket') THEN
 kind:=p_payload->>'kind';
 IF kind IS NULL OR public.dawn_gem_stats(kind) IS NULL THEN RAISE EXCEPTION 'Unknown gem.'; END IF;
END IF;
IF p_action IN ('gemfuse','gemsocket') THEN
 IF coalesce(p_payload->>'level','') !~ '^[0-9]{1,4}$' THEN RAISE EXCEPTION 'Unknown gem.'; END IF;
 lvl:=(p_payload->>'level')::int;
 IF lvl<1 THEN RAISE EXCEPTION 'Unknown gem.'; END IF;
END IF;
IF p_action='gemdig' THEN
 IF c.gem_digs>=8 THEN RAISE EXCEPTION 'The mine is spent for today.'; END IF;
 IF c.gem_digs>=3 THEN
  IF c.bloodstones<2 THEN RAISE EXCEPTION 'Not enough Petals.'; END IF;
  c.bloodstones:=c.bloodstones-2;
 END IF;
 c.gem_digs:=c.gem_digs+1;
 kind:=(ARRAY['ruby','topaz','sapphire','onyx','opal'])[1+least(4,floor(random()*5)::int)];
 lvl:=base+CASE WHEN random()<0.2 THEN 1 ELSE 0 END;
 key:=kind||':'||lvl;
 c.gems:=jsonb_set(c.gems,ARRAY[key],to_jsonb(coalesce((c.gems->>key)::int,0)+1));
 result:=jsonb_build_object('arcane',jsonb_build_object('kind',kind,'level',lvl,'did','dig'));
ELSIF p_action='gembuy' THEN
 cost:=floor(public.dawn_gold_scale(c.level)*160*base)::int;
 IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
 c.gold:=c.gold-cost; key:=kind||':'||base;
 c.gems:=jsonb_set(c.gems,ARRAY[key],to_jsonb(coalesce((c.gems->>key)::int,0)+1));
 result:=jsonb_build_object('arcane',jsonb_build_object('kind',kind,'level',base,'did','buy'));
ELSIF p_action='gemfuse' THEN
 IF lvl>9998 THEN RAISE EXCEPTION 'Unknown gem.'; END IF;
 key:=kind||':'||lvl; have:=coalesce((c.gems->>key)::int,0);
 IF have<3 THEN RAISE EXCEPTION 'Fusing needs three gems of the same kind and level.'; END IF;
 cost:=floor(public.dawn_gold_scale(c.level)*40*lvl)::int;
 IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
 c.gold:=c.gold-cost;
 IF have=3 THEN c.gems:=c.gems-key; ELSE c.gems:=jsonb_set(c.gems,ARRAY[key],to_jsonb(have-3)); END IF;
 key:=kind||':'||(lvl+1);
 c.gems:=jsonb_set(c.gems,ARRAY[key],to_jsonb(coalesce((c.gems->>key)::int,0)+1));
 result:=jsonb_build_object('arcane',jsonb_build_object('kind',kind,'level',lvl+1,'did','fuse'));
ELSIF p_action='gemmeld' THEN
 -- Three loose gems of one level, whatever their kinds, become one random gem of the next level.
 IF coalesce(p_payload->>'level','') !~ '^[0-9]{1,4}$' THEN RAISE EXCEPTION 'Unknown gem.'; END IF; lvl:=(p_payload->>'level')::int;
 SELECT coalesce(sum(g.gv::int),0) INTO have FROM jsonb_each_text(c.gems) AS g(gk,gv) WHERE split_part(g.gk,':',2)=lvl::text;
 IF lvl<1 OR have<3 THEN RAISE EXCEPTION 'Melding needs three loose gems of one level.'; END IF;
 cost:=floor(public.dawn_gold_scale(c.level)*40*lvl)::int; IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF; c.gold:=c.gold-cost; n:=3;
 FOREACH kind IN ARRAY ARRAY['ruby','topaz','sapphire','onyx','opal'] LOOP
  key:=kind||':'||lvl; have:=least(n,coalesce((c.gems->>key)::int,0)); CONTINUE WHEN have<1; n:=n-have;
  IF (c.gems->>key)::int=have THEN c.gems:=c.gems-key; ELSE c.gems:=jsonb_set(c.gems,ARRAY[key],to_jsonb((c.gems->>key)::int-have)); END IF;
 END LOOP;
 kind:=(ARRAY['ruby','topaz','sapphire','onyx','opal'])[1+least(4,floor(random()*5)::int)]; key:=kind||':'||(lvl+1);
 c.gems:=jsonb_set(c.gems,ARRAY[key],to_jsonb(coalesce((c.gems->>key)::int,0)+1));
 result:=jsonb_build_object('arcane',jsonb_build_object('kind',kind,'level',lvl+1,'did','fuse'));
ELSIF p_action IN ('gemsocket','gemunsocket') THEN
 slot:=p_payload->>'slot';
 IF slot IS NULL OR slot NOT IN ('Head','Chest','Gloves','Boots','Main Hand','Main Hand II','Off-Hand / Relic','Amulet','Ring','Talisman','Cloak') THEN RAISE EXCEPTION 'Unknown socket.'; END IF;
 old:=c.gem_sockets->slot;
 IF p_action='gemsocket' THEN
  key:=kind||':'||lvl; have:=coalesce((c.gems->>key)::int,0);
  IF have<1 THEN RAISE EXCEPTION 'You do not hold that gem.'; END IF;
  IF have=1 THEN c.gems:=c.gems-key; ELSE c.gems:=jsonb_set(c.gems,ARRAY[key],to_jsonb(have-1)); END IF;
 ELSIF old IS NULL THEN RAISE EXCEPTION 'That socket is empty.';
 END IF;
 IF old IS NOT NULL THEN
  delta:=public.dawn_gem_bonus((old->>'level')::int);
  FOREACH s IN ARRAY public.dawn_gem_stats(old->>'kind') LOOP
   c.attributes:=jsonb_set(c.attributes,ARRAY[s],to_jsonb(coalesce((c.attributes->>s)::int,10)-delta));
  END LOOP;
  key:=(old->>'kind')||':'||(old->>'level');
  c.gems:=jsonb_set(c.gems,ARRAY[key],to_jsonb(coalesce((c.gems->>key)::int,0)+1));
  c.gem_sockets:=c.gem_sockets-slot;
 END IF;
 IF p_action='gemsocket' THEN
  delta:=public.dawn_gem_bonus(lvl);
  FOREACH s IN ARRAY public.dawn_gem_stats(kind) LOOP
   c.attributes:=jsonb_set(c.attributes,ARRAY[s],to_jsonb(coalesce((c.attributes->>s)::int,10)+delta));
  END LOOP;
  c.gem_sockets:=jsonb_set(c.gem_sockets,ARRAY[slot],jsonb_build_object('kind',kind,'level',lvl));
 END IF;
 result:=jsonb_build_object('arcane',jsonb_build_object('did',p_action));
ELSIF p_action='enchant' THEN
 item:=c.equipment->'Main Hand';
 IF item IS NULL THEN RAISE EXCEPTION 'Wear a weapon to enchant it.'; END IF;
 n:=coalesce((item->>'enchant')::int,0);
 SELECT coalesce(sum(value::int),0) INTO pw FROM jsonb_each_text(public.dawn_item_stats(public.dawn_item_make(item-'enchant',(item->>'level')::int,public.dawn_item_tier(item))));
 cost:=floor(pw*6*power((n+1)::float8,1.2::float8))::int;
 IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
 c.gold:=c.gold-cost;
 c.attributes:=public.dawn_apply_item(c.attributes,item,-1);
 st:=public.dawn_item_make(item||jsonb_build_object('enchant',n+1),(item->>'level')::int,public.dawn_item_tier(item));
 -- An older weapon never loses strength to the newer formula.
 SELECT jsonb_object_agg(j.k,greatest(coalesce((public.dawn_item_stats(item)->>j.k)::int+2,0),coalesce((st->'stats'->>j.k)::int,0))) INTO old FROM (SELECT jsonb_object_keys(public.dawn_item_stats(item)||(st->'stats')) AS k) j;
 item:=st||jsonb_build_object('stats',old,'bonus',(old->>coalesce(item->>'stat','str'))::int);
 c.attributes:=public.dawn_apply_item(c.attributes,item,1);
 c.equipment:=jsonb_set(c.equipment,ARRAY['Main Hand'],item);
 result:=jsonb_build_object('arcane',jsonb_build_object('did','enchant','level',n+1));
ELSE RAISE EXCEPTION 'Unknown action.';
END IF;
UPDATE public.characters SET gold=c.gold,bloodstones=c.bloodstones,attributes=c.attributes,equipment=c.equipment,gems=c.gems,gem_sockets=c.gem_sockets,gem_day=c.gem_day,gem_digs=c.gem_digs WHERE id=c.id;
IF c.gold<>beforegold OR c.bloodstones<>beforestones THEN INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,p_action,c.gold-beforegold,c.bloodstones-beforestones); END IF;
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result',result);
END $function$;
INSERT INTO public.gear_catalog(catalog_id,definition) VALUES
(2206,'{"name": "Morrow’s Soul Lantern", "art": "relic-0-0", "slot": "Amulet", "stat": "lee", "class": "Bloodwarrior", "requiredLevel": 25, "shop": "The Alchemist", "tier": 3, "extra": ["vit", "res", "lck"]}'::jsonb),
(2207,'{"name": "Gravedigger’s Soul Spade", "art": "relic-0-1", "slot": "Main Hand", "stat": "str", "class": "Necromancer", "requiredLevel": 25, "shop": "The Armory", "tier": 3, "extra": ["pen", "vit", "lck"]}'::jsonb),
(2208,'{"name": "Shroud of the Sexton", "art": "relic-0-2", "slot": "Cloak", "stat": "arm", "class": "Plague Bringer", "requiredLevel": 25, "shop": "The Alchemist", "tier": 3, "extra": ["res", "spd", "vit"]}'::jsonb),
(2209,'{"name": "Crown of the Mire", "art": "relic-1-0", "slot": "Head", "stat": "wis", "class": "Shadow Assassin", "requiredLevel": 25, "shop": "The Armory", "tier": 3, "extra": ["mag", "res", "vit"]}'::jsonb),
(2210,'{"name": "Leech Signet", "art": "relic-1-1", "slot": "Ring", "stat": "lee", "class": "MageKnight", "requiredLevel": 25, "shop": "The Alchemist", "tier": 3, "extra": ["lck", "pre", "agi"]}'::jsonb),
(2211,'{"name": "Bogglass Eye", "art": "relic-1-2", "slot": "Off-Hand / Relic", "stat": "mag", "class": "Bloodwarrior", "requiredLevel": 25, "shop": "The Alchemist", "tier": 3, "extra": ["wis", "res", "lee"]}'::jsonb),
(2212,'{"name": "Halden’s Sun Helm", "art": "relic-2-0", "slot": "Head", "stat": "arm", "class": "Necromancer", "requiredLevel": 25, "shop": "The Armory", "tier": 3, "extra": ["str", "vit", "res"]}'::jsonb),
(2213,'{"name": "Penitent’s Longsword", "art": "relic-2-1", "slot": "Main Hand", "stat": "str", "class": "Plague Bringer", "requiredLevel": 25, "shop": "The Armory", "tier": 3, "extra": ["mag", "pen", "pre"]}'::jsonb),
(2214,'{"name": "Gauntlets of the Inquest", "art": "relic-2-2", "slot": "Gloves", "stat": "pre", "class": "Shadow Assassin", "requiredLevel": 25, "shop": "The Armory", "tier": 3, "extra": ["str", "pen", "agi"]}'::jsonb),
(2215,'{"name": "Antler King’s Crown", "art": "relic-3-0", "slot": "Head", "stat": "agi", "class": "MageKnight", "requiredLevel": 25, "shop": "The Armory", "tier": 3, "extra": ["spd", "lck", "vit"]}'::jsonb),
(2216,'{"name": "Heartwood Staff", "art": "relic-3-1", "slot": "Main Hand", "stat": "mag", "class": "Bloodwarrior", "requiredLevel": 25, "shop": "The Alchemist", "tier": 3, "extra": ["wis", "lee", "pen"]}'::jsonb),
(2217,'{"name": "Rootwalker Boots", "art": "relic-3-2", "slot": "Boots", "stat": "spd", "class": "Necromancer", "requiredLevel": 25, "shop": "The Armory", "tier": 3, "extra": ["agi", "arm", "vit"]}'::jsonb),
(2218,'{"name": "Varga’s Frozen Halo", "art": "relic-4-0", "slot": "Talisman", "stat": "res", "class": "Plague Bringer", "requiredLevel": 25, "shop": "The Alchemist", "tier": 3, "extra": ["mag", "wis", "vit"]}'::jsonb),
(2219,'{"name": "Icebound Saintplate", "art": "relic-4-1", "slot": "Chest", "stat": "vit", "class": "Shadow Assassin", "requiredLevel": 25, "shop": "The Armory", "tier": 3, "extra": ["arm", "res", "str"]}'::jsonb),
(2220,'{"name": "Icicle Fangs", "art": "relic-4-2", "slot": "Main Hand", "stat": "agi", "class": "MageKnight", "requiredLevel": 25, "shop": "The Armory", "tier": 3, "extra": ["spd", "pre", "pen"]}'::jsonb),
(2221,'{"name": "Skullwall Cuirass", "art": "relic-5-0", "slot": "Chest", "stat": "arm", "class": "Bloodwarrior", "requiredLevel": 25, "shop": "The Armory", "tier": 3, "extra": ["vit", "str", "res"]}'::jsonb),
(2222,'{"name": "Furnace Heart", "art": "relic-5-1", "slot": "Off-Hand / Relic", "stat": "vit", "class": "Necromancer", "requiredLevel": 25, "shop": "The Alchemist", "tier": 3, "extra": ["str", "mag", "lee"]}'::jsonb),
(2223,'{"name": "Bone Colossus Fists", "art": "relic-5-2", "slot": "Gloves", "stat": "str", "class": "Plague Bringer", "requiredLevel": 25, "shop": "The Armory", "tier": 3, "extra": ["pen", "arm", "pre"]}'::jsonb),
(2224,'{"name": "Mantle of Cinders", "art": "relic-6-0", "slot": "Cloak", "stat": "lck", "class": "Shadow Assassin", "requiredLevel": 25, "shop": "The Alchemist", "tier": 3, "extra": ["agi", "mag", "spd"]}'::jsonb),
(2225,'{"name": "The Duchess’s Fan", "art": "relic-6-1", "slot": "Main Hand", "stat": "agi", "class": "MageKnight", "requiredLevel": 25, "shop": "The Armory", "tier": 3, "extra": ["pre", "lck", "lee"]}'::jsonb),
(2226,'{"name": "Ember Ruby Band", "art": "relic-6-2", "slot": "Ring", "stat": "mag", "class": "Bloodwarrior", "requiredLevel": 25, "shop": "The Alchemist", "tier": 3, "extra": ["pen", "wis", "lck"]}'::jsonb),
(2227,'{"name": "The Last Baton", "art": "relic-7-0", "slot": "Main Hand", "stat": "wis", "class": "Necromancer", "requiredLevel": 25, "shop": "The Alchemist", "tier": 3, "extra": ["mag", "lee", "res"]}'::jsonb),
(2228,'{"name": "Mask of Stitched Mouths", "art": "relic-7-1", "slot": "Head", "stat": "pre", "class": "Plague Bringer", "requiredLevel": 25, "shop": "The Armory", "tier": 3, "extra": ["agi", "mag", "lck"]}'::jsonb),
(2229,'{"name": "Organpipe Talisman", "art": "relic-7-2", "slot": "Talisman", "stat": "wis", "class": "Shadow Assassin", "requiredLevel": 25, "shop": "The Alchemist", "tier": 3, "extra": ["res", "vit", "mag"]}'::jsonb),
(2230,'{"name": "Crown of Swords", "art": "relic-8-0", "slot": "Head", "stat": "str", "class": "MageKnight", "requiredLevel": 25, "shop": "The Armory", "tier": 3, "extra": ["arm", "pen", "vit"]}'::jsonb),
(2231,'{"name": "Titan’s Cleaver", "art": "relic-8-1", "slot": "Main Hand", "stat": "str", "class": "Bloodwarrior", "requiredLevel": 25, "shop": "The Armory", "tier": 3, "extra": ["pen", "vit", "arm"]}'::jsonb),
(2232,'{"name": "Titan Greaves", "art": "relic-8-2", "slot": "Boots", "stat": "arm", "class": "Necromancer", "requiredLevel": 25, "shop": "The Armory", "tier": 3, "extra": ["spd", "vit", "str"]}'::jsonb),
(2233,'{"name": "Wings of the Last Dawn", "art": "relic-9-0", "slot": "Cloak", "stat": "res", "class": "Plague Bringer", "requiredLevel": 25, "shop": "The Alchemist", "tier": 3, "extra": ["agi", "mag", "vit"]}'::jsonb),
(2234,'{"name": "Broken Sun Halo", "art": "relic-9-1", "slot": "Amulet", "stat": "lck", "class": "Shadow Assassin", "requiredLevel": 25, "shop": "The Alchemist", "tier": 3, "extra": ["str", "mag", "agi"]}'::jsonb),
(2235,'{"name": "Reliquary of the Blind Seraph", "art": "relic-9-2", "slot": "Off-Hand / Relic", "stat": "mag", "class": "MageKnight", "requiredLevel": 25, "shop": "The Alchemist", "tier": 3, "extra": ["wis", "lck", "lee"]}'::jsonb)
ON CONFLICT (catalog_id) DO UPDATE SET definition=EXCLUDED.definition;
-- MageKnights were created with an assassin's starting attributes; give them their own on top.
UPDATE public.characters SET attributes=attributes||jsonb_build_object('str',(attributes->>'str')::int+4,'mag',(attributes->>'mag')::int+3,'arm',(attributes->>'arm')::int+2) WHERE class='MageKnight';
DO $g$ DECLARE f text; BEGIN
FOREACH f IN ARRAY ARRAY['dawn_ratio(numeric,integer)','dawn_fighter(public.characters,integer)','dawn_beast(integer,numeric,numeric,integer)','dawn_blow(jsonb,text,text)','dawn_round(jsonb,text)','dawn_instinct(jsonb)','dawn_duel(jsonb,jsonb)','dawn_gain(public.characters,integer,integer)','dawn_gear_bonus(integer,integer)','dawn_item_make(jsonb,integer,integer)','dawn_loot(integer,integer)','dawn_site(integer,integer)','dawn_spoils(uuid,integer,integer)','dawn_gem_base(integer)','dawn_gem_bonus(integer)','dawn_item_tier(jsonb)','dawn_oath_list()'] LOOP EXECUTE 'REVOKE ALL ON FUNCTION public.'||f||' FROM PUBLIC, anon, authenticated'; EXECUTE 'GRANT EXECUTE ON FUNCTION public.'||f||' TO service_role'; END LOOP;
FOREACH f IN ARRAY ARRAY['dawn_fight(text,jsonb)','dawn_smith(text,jsonb)','dawn_oath(text,jsonb)','dawn_foe(text,jsonb)','dawn_combat()','dawn_battle()','dawn_arena(uuid,uuid,boolean)'] LOOP EXECUTE 'REVOKE ALL ON FUNCTION public.'||f||' FROM PUBLIC, anon'; EXECUTE 'GRANT EXECUTE ON FUNCTION public.'||f||' TO authenticated, service_role'; END LOOP;
END $g$;
