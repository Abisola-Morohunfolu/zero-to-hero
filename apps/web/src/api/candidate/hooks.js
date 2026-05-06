import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { appUserQueryOptions } from "@/api/auth/hooks";
import { getSupabaseClient } from "@/lib/supabase";
import { getCandidateProfile, registerCandidateAsset, requestCandidateAssetUploadUrl, skipCandidateAssetsOnboardingStep, updateCandidateProfile, } from "./index";
export function candidateProfileQueryOptions(accessToken) {
    return {
        queryKey: ["candidate", "profile", accessToken],
        queryFn: () => getCandidateProfile(accessToken),
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: false,
        refetchOnWindowFocus: false,
    };
}
export function useCandidateProfileQuery(accessToken) {
    return useQuery({
        ...(accessToken
            ? candidateProfileQueryOptions(accessToken)
            : {
                queryKey: ["candidate", "profile", "anonymous"],
            }),
        enabled: Boolean(accessToken),
    });
}
export function useUpdateCandidateProfileMutation(accessToken) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (body) => {
            if (!accessToken) {
                throw new Error("No candidate session is available.");
            }
            return updateCandidateProfile(accessToken, body);
        },
        onSuccess: (response) => {
            if (!accessToken) {
                return;
            }
            setCandidateWorkspaceQueryData(queryClient, accessToken, response);
        },
    });
}
export function useUploadCandidateAssetMutation(accessToken) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ assetType, file }) => {
            if (!accessToken) {
                throw new Error("No candidate session is available.");
            }
            const uploadResponse = await requestCandidateAssetUploadUrl(accessToken, {
                assetType,
                fileName: file.name,
                mimeType: file.type || "application/octet-stream",
                sizeBytes: file.size,
            });
            const { upload } = uploadResponse;
            const { error } = await getSupabaseClient()
                .storage
                .from(upload.bucketName)
                .uploadToSignedUrl(upload.storagePath, upload.token, file, {
                contentType: upload.mimeType,
                upsert: false,
            });
            if (error) {
                throw new Error(error.message);
            }
            return registerCandidateAsset(accessToken, {
                assetType,
                bucketName: upload.bucketName,
                storagePath: upload.storagePath,
                originalFileName: upload.originalFileName,
                mimeType: upload.mimeType,
                sizeBytes: upload.sizeBytes,
            });
        },
        onSuccess: (response) => {
            if (!accessToken) {
                return;
            }
            setCandidateWorkspaceQueryData(queryClient, accessToken, response);
        },
    });
}
export function useSkipCandidateAssetsStepMutation(accessToken) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async () => {
            if (!accessToken) {
                throw new Error("No candidate session is available.");
            }
            return skipCandidateAssetsOnboardingStep(accessToken);
        },
        onSuccess: (response) => {
            if (!accessToken) {
                return;
            }
            setCandidateWorkspaceQueryData(queryClient, accessToken, response);
        },
    });
}
function setCandidateWorkspaceQueryData(queryClient, accessToken, response) {
    queryClient.setQueryData(candidateProfileQueryOptions(accessToken).queryKey, response);
    queryClient.setQueryData(appUserQueryOptions(accessToken).queryKey, (current) => {
        if (!current || typeof current !== "object" || !("user" in current)) {
            return current;
        }
        return {
            ...current,
            candidateProfile: response.candidateProfile,
        };
    });
}
