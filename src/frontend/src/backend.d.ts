import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface VideoGeneration {
    status: GenerationStatus;
    title: string;
    prompt: string;
}
export type GenerationStatus = {
    __kind__: "pending";
    pending: null;
} | {
    __kind__: "completed";
    completed: string;
};
export interface FeaturedVideo {
    url: string;
    title: string;
    description: string;
}
export interface backendInterface {
    addFeaturedVideo(title: string, description: string, url: string): Promise<void>;
    createGeneration(prompt: string, title: string): Promise<void>;
    getAllGenerations(): Promise<Array<VideoGeneration>>;
    getFeaturedVideos(): Promise<Array<FeaturedVideo>>;
    _initializeAccessControlWithSecret(secret: string): Promise<void>;
}
