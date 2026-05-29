export interface StoryboardScene {
  sceneNumber: number;
  title: string;
  action: string;
  cameraAngle: string;
  dialogue?: string;
  narration?: string;
  visualPrompt: string;
  seedQuery: string;
  imageUrl?: string;
}

export interface StoryboardResponse {
  scenes: StoryboardScene[];
  premise: string;
  characterProfile?: string;
  aspectRatio: string;
  quotaFallback?: boolean;
  language?: string;
}
