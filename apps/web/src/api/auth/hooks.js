import { queryOptions, useQuery } from "@tanstack/react-query";
import { getMe } from "./index";
function appUserQueryOptions(accessToken) {
  return queryOptions({
    queryKey: ["auth", "app-user", accessToken],
    queryFn: () => getMe(accessToken),
    staleTime: 3e4,
    gcTime: 5 * 6e4,
    retry: false,
    refetchOnWindowFocus: false
  });
}
function useAppUserQuery(accessToken) {
  return useQuery({
    ...accessToken ? appUserQueryOptions(accessToken) : { queryKey: ["auth", "app-user", "anonymous"] },
    enabled: Boolean(accessToken)
  });
}
export {
  appUserQueryOptions,
  useAppUserQuery
};
