import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FeaturedVideo, VideoGeneration } from "../backend.d";
import { useActor } from "./useActor";

export function useGetAllGenerations() {
  const { actor, isFetching } = useActor();
  return useQuery<VideoGeneration[]>({
    queryKey: ["generations"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllGenerations();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 3000,
  });
}

export function useGetFeaturedVideos() {
  const { actor, isFetching } = useActor();
  return useQuery<FeaturedVideo[]>({
    queryKey: ["featuredVideos"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getFeaturedVideos();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateGeneration() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      prompt,
      title,
    }: { prompt: string; title: string }) => {
      if (!actor) throw new Error("Not connected");
      return actor.createGeneration(prompt, title);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["generations"] });
    },
  });
}
