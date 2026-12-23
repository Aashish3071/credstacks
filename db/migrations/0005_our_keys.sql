-- Credstacks now makes every ad with its own AI keys. Ads that were waiting on a person's own key can't carry on.
with stopped as (
  update studio_jobs set state = 'failed', held_until = null, updated_at = now()
  where own_key and state in ('blocked', 'queued', 'running', 'waiting')
  returning user_id, item_id
)
update studio_items i set data = i.data || '{"status": "failed", "error": "This was made with your own AI key, which the studio no longer uses. Please make it again."}'::jsonb, updated_at = now()
from stopped s where i.user_id = s.user_id and i.id = s.item_id;
