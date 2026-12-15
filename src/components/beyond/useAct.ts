import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useI18n } from "@/lib/i18n/I18nProvider";

/** Runs one change, says whether it worked, and refreshes the lists that depend on it. */
export function useAct(...keys: (readonly unknown[])[]) {
  const queryClient = useQueryClient();
  const { t } = useI18n();
  return async (work: () => PromiseLike<{ error: unknown } | void>): Promise<boolean> => {
    let ok = true;
    try {
      const result = await work();
      if (result && result.error) throw result.error;
      toast.success(t("actionDone"));
    } catch {
      ok = false;
      toast.error(t("actionFailed"));
    }
    await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
    return ok;
  };
}
