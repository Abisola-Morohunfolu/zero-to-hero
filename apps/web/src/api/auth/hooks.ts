import { queryOptions, useQuery } from "@tanstack/react-query";

import { getMe } from "./index";

export function appUserQueryOptions(accessToken: string) {
  return queryOptions({
    queryKey: ["auth", "app-user", accessToken],
    queryFn: () => getMe(accessToken),
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export function useAppUserQuery(accessToken: string | null) {
  return useQuery({
    ...(accessToken ? appUserQueryOptions(accessToken) : { queryKey: ["auth", "app-user", "anonymous"] }),
    enabled: Boolean(accessToken),
  });
}
