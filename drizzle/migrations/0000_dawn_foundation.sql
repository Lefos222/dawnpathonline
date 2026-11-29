CREATE TABLE public.profiles(id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, display_name text, settings jsonb NOT NULL DEFAULT '{"audio":true,"master":60,"music":35,"effects":60}');
GRANT SELECT,UPDATE ON public.profiles TO authenticated; GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profiles_select ON public.profiles FOR SELECT TO authenticated USING(id=auth.uid());
CREATE POLICY profiles_update ON public.profiles FOR UPDATE TO authenticated USING(id=auth.uid()) WITH CHECK(id=auth.uid());
CREATE FUNCTION public.dawn_profile_signup() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN INSERT INTO public.profiles(id,display_name) VALUES(NEW.id,NEW.raw_user_meta_data->>'full_name'); RETURN NEW; END; $$;
CREATE TRIGGER dawn_profile_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.dawn_profile_signup();
CREATE TABLE public.characters(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,name text NOT NULL CHECK(name ~ '^[A-Za-z0-9]{3,16}$'),race text NOT NULL CHECK(race IN ('Human','Elf','Spirit','Vampire')),class text NOT NULL CHECK(class IN ('Bloodwarrior','Necromancer','Plague Bringer','Shadow Assassin')),gender text NOT NULL CHECK(gender IN ('Male','Female')),level int NOT NULL DEFAULT 1 CHECK(level BETWEEN 1 AND 150),xp int NOT NULL DEFAULT 0 CHECK(xp>=0),gold int NOT NULL DEFAULT 100 CHECK(gold>=0),bloodstones int NOT NULL DEFAULT 5 CHECK(bloodstones>=0),blood_energy int NOT NULL DEFAULT 100 CHECK(blood_energy BETWEEN 0 AND 100),energy_updated_at timestamptz NOT NULL DEFAULT now(),attributes jsonb NOT NULL DEFAULT '{"str":10,"agi":10,"mag":10,"vit":10,"lck":10}',bought jsonb NOT NULL DEFAULT '{"str":0,"agi":0,"mag":0,"vit":0,"lck":0}',attribute_points int NOT NULL DEFAULT 0,activity jsonb,completed_missions int NOT NULL DEFAULT 0,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.characters TO authenticated; GRANT ALL ON public.characters TO service_role;
ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY; CREATE POLICY character_owner ON public.characters FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE UNIQUE INDEX dawn_unique_name ON public.characters(lower(name));
CREATE TABLE public.transactions(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),character_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,action text NOT NULL,gold_delta int NOT NULL,stone_delta int NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.transactions TO authenticated; GRANT ALL ON public.transactions TO service_role; ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY transaction_owner ON public.transactions FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.characters c WHERE c.id=character_id AND c.user_id=auth.uid()));
CREATE INDEX dawn_transactions_owner ON public.transactions(character_id);
CREATE FUNCTION public.dawn_game(p_action text,p_payload jsonb DEFAULT '{}') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.characters; ticks int; cost int; k text; p int; mins int; mult int; gm int; title text; oldgold int; oldstones int; rxp int:=0; rgold int:=0; result jsonb:='{}';
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
IF p_action='create' THEN
 INSERT INTO public.characters(user_id,name,race,class,gender) VALUES(auth.uid(),p_payload->>'name',p_payload->>'race',p_payload->>'class',p_payload->>'gender') RETURNING * INTO c;
 RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now());
END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RETURN jsonb_build_object('character',null,'serverTime',now()); END IF;
oldgold:=c.gold; oldstones:=c.bloodstones;
ticks:=greatest(0,floor(extract(epoch FROM now()-c.energy_updated_at)/300)::int);
IF c.blood_energy=100 THEN c.energy_updated_at:=now(); ELSIF ticks>0 THEN c.blood_energy:=least(100,c.blood_energy+ticks); c.energy_updated_at:=c.energy_updated_at+ticks*interval '5 minutes'; END IF;
IF p_action='mission' THEN
 IF c.activity IS NOT NULL THEN RAISE EXCEPTION 'Finish your current activity first.'; END IF;
 p:=(p_payload->>'id')::int;
 IF p NOT IN (1,2,3) THEN RAISE EXCEPTION 'Unknown mission.'; END IF;
 mins:=p*5; mult:=CASE p WHEN 1 THEN 8 WHEN 2 THEN 15 ELSE 24 END; gm:=CASE p WHEN 1 THEN 5 WHEN 2 THEN 9 ELSE 14 END;
 title:=CASE p WHEN 1 THEN 'Hunt the Inquisition Scout' WHEN 2 THEN 'Clear the Forgotten Crypt' ELSE 'Raid the Alchemist’s Carriage' END;
 IF c.blood_energy<mins THEN RAISE EXCEPTION 'Not enough Blood Energy.'; END IF;
 c.blood_energy:=c.blood_energy-mins; c.activity:=jsonb_build_object('type','mission','name',title,'id',p,'ends',now()+mins*interval '1 minute','xp',c.level*mult,'gold',floor(c.level*gm*5*(CASE WHEN c.race='Human' THEN 1.03 ELSE 1 END)));
ELSIF p_action='instant' THEN
 IF c.activity->>'type' IS DISTINCT FROM 'mission' THEN RAISE EXCEPTION 'No mission is active.'; END IF;
 cost:=greatest(0,ceil(extract(epoch FROM (c.activity->>'ends')::timestamptz-now())/300)::int);
 IF c.bloodstones<cost THEN RAISE EXCEPTION 'Not enough Bloodstones.'; END IF;
 c.bloodstones:=c.bloodstones-cost; c.activity:=jsonb_set(c.activity,'{ends}',to_jsonb(now()));
ELSIF p_action='watch' THEN
 IF c.activity IS NOT NULL THEN RAISE EXCEPTION 'Finish your current activity first.'; END IF;
 p:=(p_payload->>'hours')::int; IF p<1 OR p>10 THEN RAISE EXCEPTION 'Choose 1 to 10 hours.'; END IF;
 c.activity:=jsonb_build_object('type','watch','name','The Night Watch','ends',now()+p*interval '1 hour','gold',c.level*35*p);
ELSIF p_action='cancel' THEN
 IF c.activity->>'type' IS DISTINCT FROM 'watch' THEN RAISE EXCEPTION 'Only a watch shift can be abandoned.'; END IF; c.activity:=null;
ELSIF p_action='complete' THEN
 IF c.activity IS NULL THEN RAISE EXCEPTION 'Already collected.'; END IF;
 IF (c.activity->>'ends')::timestamptz>now() THEN RAISE EXCEPTION 'This activity is not finished.'; END IF;
 IF c.activity->>'type'='mission' THEN RAISE EXCEPTION 'Use battle completion for missions.'; END IF;
 rgold:=(c.activity->>'gold')::int; result:=jsonb_build_object('title','Shift complete','gold',rgold,'xp',0); c.activity:=null;
ELSIF p_action='attribute' THEN
 k:=p_payload->>'attribute'; IF k NOT IN ('str','agi','mag','vit','lck') THEN RAISE EXCEPTION 'Unknown attribute.'; END IF;
 p:=(c.bought->>k)::int; cost:=floor(5*power(1.12,p))+p*2;
 IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
 c.gold:=c.gold-cost; c.attributes:=jsonb_set(c.attributes,ARRAY[k],to_jsonb((c.attributes->>k)::int+1)); c.bought:=jsonb_set(c.bought,ARRAY[k],to_jsonb(p+1));
ELSIF p_action<>'state' THEN RAISE EXCEPTION 'Unknown action.';
END IF;
c.gold:=c.gold+rgold; c.xp:=c.xp+rxp;
UPDATE public.characters SET gold=c.gold,bloodstones=c.bloodstones,blood_energy=c.blood_energy,energy_updated_at=c.energy_updated_at,attributes=c.attributes,bought=c.bought,activity=c.activity WHERE id=c.id;
IF p_action<>'state' THEN INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,p_action,c.gold-oldgold,c.bloodstones-oldstones); END IF;
RETURN jsonb_build_object('character',to_jsonb(c),'result',result,'serverTime',now());
EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'That name is taken, or you already have a character.';
END; $$;
REVOKE ALL ON FUNCTION public.dawn_game(text,jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.dawn_game(text,jsonb) TO authenticated;