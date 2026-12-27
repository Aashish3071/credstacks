-- One currency for every AI ad: credits (lib/studio/credits.ts). Rows counted in images and clips stay as history and no
-- longer add up to anything. Bought or monthly credits will be positive rows of the same kind.
alter table studio_usage drop constraint if exists studio_usage_kind_check;
alter table studio_usage add constraint studio_usage_kind_check check (kind in ('image', 'clip', 'credit'));
