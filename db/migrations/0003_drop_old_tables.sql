-- This Neon database was first used for an older site. Kptaan approved deleting that site's five tables on 2026-12-23.
-- It stops without deleting anything if a table holds more rows than the list they approved.
do $$
declare
  old record;
  found bigint;
begin
  for old in select * from (values ('Article', 1), ('Channel', 9), ('ToolAffiliate', 6), ('RawNews', 0), ('Subscriber', 0)) as t (name, approved) loop
    if to_regclass(format('public.%I', old.name)) is not null then
      execute format('select count(*) from public.%I', old.name) into found;
      if found > old.approved then
        raise exception 'Table % has % rows, but only % were approved for deletion', old.name, found, old.approved;
      end if;
    end if;
  end loop;
end $$;

drop table if exists public."Article", public."RawNews", public."Channel", public."ToolAffiliate", public."Subscriber";
