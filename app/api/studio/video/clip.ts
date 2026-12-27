import { Shown } from "@/lib/studio/providers";
import { backend } from "@/lib/studio/server";

// A single clip belongs to whoever paid for it: the credit row carries its job name.
export const ownClip = {
  name: (outside: string) => `gateway_${outside}`,
  async rename(user: string, ref: string, job: string) {
    await backend().pool.query("update studio_usage set job_id = $3 where user_id = $1 and job_id = $2", [user, ref, job]);
  },
  async find(user: string, job: string | null) {
    if (!job?.startsWith("gateway_")) throw new Shown("That video job isn’t valid.", 400);
    const { rowCount } = await backend().pool.query("select 1 from studio_usage where user_id = $1 and job_id = $2", [user, job]);
    if (!rowCount) throw new Shown("That video job isn’t valid.", 400);
    return { outside: job.slice("gateway_".length), job };
  },
};
