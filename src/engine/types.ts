import type * as THREE from 'three';
import type { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { HolidayAudio } from './audio-synth';
import type { SceneSparkFX } from './splat-fx';

export type SceneId = 'snowglobe' | 'express' | 'lighthouse' | 'atelier' | 'teahouse' | 'rooftop';
export type MoodPreset = 'quiet' | 'snowfall' | 'celebration';
export type LampTone = 'amber' | 'champagne' | 'glacial';
export type CameraPresetId = 'overview' | 'gifts' | 'card' | 'exterior';
export type Locale = 'en' | 'zh';
export type Point3 = [number, number, number];
export interface CameraShot { position: Point3; target: Point3 }
export type DirectorCue =
  | { at: number; action: 'camera'; shot: CameraShot; duration: number }
  | { at: number; action: CameraPresetId | 'voyage'; duration?: number }
  | { at: number; action: 'open' | 'gravity' | 'wireframe' | 'fireworks' };
export type CollisionBox = readonly [number, number, number, number];
export type DirectorScript = DirectorCue[];
export interface GiftSlotSpec { id: string; position: Point3; rotation?: number }
export interface PostcardPayload { to: string; from: string; msg: string }
export interface InteractableHit {
  id: string;
  object: THREE.Object3D;
  labelKey: string;
  cursor?: 'pointer' | 'grab';
  onInteract(point: THREE.Vector3, instanceId?: number): void;
}
export interface RuntimeState { gravity: boolean; wireframe: boolean; newYear: boolean; exterior: boolean }
export interface SceneBuildContext {
  locale: Locale;
  postcard: PostcardPayload;
  world: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  bloom: UnrealBloomPass;
  lights: { hemi: THREE.HemisphereLight; sun: THREE.DirectionalLight };
  audio: HolidayAudio;
  sparkFX: SceneSparkFX;
  unlockStamp(stampId?: string): void;
  getMood(): MoodPreset;
  getLampTone(): LampTone;
  emitEvent(type: HolidayAnalyticsEvent['type'], payload: Record<string, unknown>): void;
  openPostcard(): void;
  requestShadowUpdate(): void;
  toggleGravity(): void;
  toggleFireworks(): void;
  notify(messageOrKey: string, action?: { label: string; onClick: () => void }): void;
  navigateScene(target: SceneId): void;
}
export interface BuiltScene {
  root: THREE.Group;
  cabinGroup: THREE.Group;
  exteriorGroup: THREE.Group;
  windowTarget: THREE.Object3D;
  interactables: InteractableHit[];
  update(dt: number, elapsed: number, state: RuntimeState): void;
  setMood?(mood: MoodPreset): void;
  setLampTone?(tone: LampTone): void;
  setMeteorShower?(enabled: boolean): void;
  setGravityMode(enabled: boolean): void;
  setWireframeMode(enabled: boolean): void;
  setNewYearMode(enabled: boolean): void;
  updatePostcardTexture(payload: PostcardPayload, locale: Locale): void;
  dynamicCollisionBoxes?(): readonly CollisionBox[];
  getVoyageCurves(): { exit: THREE.CatmullRomCurve3; orbit: THREE.CatmullRomCurve3 };
  dispose(): void;
}
export interface SceneDefinition {
  id: SceneId;
  eyeHeight: number;
  crouchHeight: number;
  spawn: CameraShot;
  presets: Record<CameraPresetId, CameraShot>;
  directorCues: { portrait: DirectorScript; wide: DirectorScript };
  collisionBounds: { x: [number, number]; z: [number, number] };
  collisionBoxes: Array<[number, number, number, number]>;
  collisionRadius?: number;
  giftSlots: GiftSlotSpec[];
  createMiniature(index: number): THREE.Group;
  build(ctx: SceneBuildContext): Promise<BuiltScene>;
}
export interface HolidayAnalyticsEvent {
  source: 'kynvio-holiday-3d';
  version: 1;
  type: 'ready' | 'gift_opened' | 'stamp_unlocked' | 'combo_clear' | 'lofi_used'
    | 'wallpaper_saved' | 'card_shared' | 'prompt_copied' | 'egg_triggered' | 'cta_click'
    | 'claim_reward' | 'request_ai_greeting' | 'error';
  payload: Record<string,unknown>;
}
export type BridgeEvent = HolidayAnalyticsEvent;
export interface MountOptions {
  sceneId: SceneId; locale: Locale; director?: boolean; newYear?: boolean; embed?: boolean;
  postcard?: PostcardPayload; onEvent?: (event: HolidayAnalyticsEvent)=>void;
}
export interface SceneDiagnostics {
  sceneId: SceneId; renderer: string; fps: number; frame: number; drawCalls: number; triangles: number; splats: number;
  pixelRatio: number; openedCount: number; assetSources: Record<string,string>; running: boolean;
}
export interface MountedScene {
  setLocale(locale: Locale): void;
  setCameraPreset(id: CameraPresetId): void;
  openNextGift(): void;
  openPostcard(): void;
  toggleGravity(): void;
  toggleVoyage(): void;
  toggleWireframe(): void;
  toggleFireworks(): void;
  updatePostcard(payload: PostcardPayload): void;
  capturePolaroidDataUrl(): Promise<string>;
  startDirector(mode:'portrait'|'wide'): void;
  getDiagnostics(): SceneDiagnostics;
  dispose(): void;
}
