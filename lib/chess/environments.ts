export type ChessEnvironmentId =
  | "classic-room"
  | "space"
  | "park"
  | "cyber-neon"
  | "ocean-sunset"
  | "snow-peak"
  | "desert-dunes";

export type ChessEnvironmentConfig = {
  id: ChessEnvironmentId;
  label: string;
  description: string;
  backgroundColor: number;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  ambientColor: number;
  ambientIntensity: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  hemiIntensity: number;
  keyLightColor: number;
  keyLightIntensity: number;
  keyLightPosition: [number, number, number];
  rimLightColor: number;
  rimLightIntensity: number;
  lightSquareColor: number;
  darkSquareColor: number;
  boardFrameColor: number;
};

export const CHESS_ENVIRONMENTS: Record<
  ChessEnvironmentId,
  ChessEnvironmentConfig
> = {
  "classic-room": {
    id: "classic-room",
    label: "Classic Room",
    description: "Warm mahogany study with soft studio lighting",
    backgroundColor: 0x1a1512,
    fogColor: 0x1a1512,
    fogNear: 18,
    fogFar: 46,
    ambientColor: 0xfff3e0,
    ambientIntensity: 0.55,
    hemiSkyColor: 0xffe8c8,
    hemiGroundColor: 0x3b281c,
    hemiIntensity: 0.65,
    keyLightColor: 0xfff1d6,
    keyLightIntensity: 2.1,
    keyLightPosition: [7, 13, 8],
    rimLightColor: 0xf59e0b,
    rimLightIntensity: 0.55,
    lightSquareColor: 0xeadbc8,
    darkSquareColor: 0x6b442a,
    boardFrameColor: 0x3d2415,
  },
  space: {
    id: "space",
    label: "Space",
    description: "Deep cosmic orbit with starfield and ringed planet",
    backgroundColor: 0x050814,
    fogColor: 0x050814,
    fogNear: 24,
    fogFar: 65,
    ambientColor: 0xc7d2fe,
    ambientIntensity: 0.5,
    hemiSkyColor: 0x60a5fa,
    hemiGroundColor: 0x0f172a,
    hemiIntensity: 0.6,
    keyLightColor: 0xf8fafc,
    keyLightIntensity: 2.2,
    keyLightPosition: [8, 14, 6],
    rimLightColor: 0x38bdf8,
    rimLightIntensity: 0.9,
    lightSquareColor: 0xdbeafe,
    darkSquareColor: 0x1e293b,
    boardFrameColor: 0x0f172a,
  },
  park: {
    id: "park",
    label: "Park",
    description: "Sunlit outdoor park with trees and afternoon shadows",
    backgroundColor: 0x8ec5e8,
    fogColor: 0xaad4ee,
    fogNear: 22,
    fogFar: 60,
    ambientColor: 0xffffff,
    ambientIntensity: 0.6,
    hemiSkyColor: 0xdbeafe,
    hemiGroundColor: 0x3f6212,
    hemiIntensity: 0.85,
    keyLightColor: 0xfffbeb,
    keyLightIntensity: 2.4,
    keyLightPosition: [10, 15, 7],
    rimLightColor: 0xfde68a,
    rimLightIntensity: 0.45,
    lightSquareColor: 0xf5f5f4,
    darkSquareColor: 0x3f624d,
    boardFrameColor: 0x57534e,
  },
  "cyber-neon": {
    id: "cyber-neon",
    label: "Cyber Neon",
    description: "Synthwave grid with cyan and magenta rim lighting",
    backgroundColor: 0x090414,
    fogColor: 0x110724,
    fogNear: 18,
    fogFar: 52,
    ambientColor: 0xe9d5ff,
    ambientIntensity: 0.5,
    hemiSkyColor: 0x22d3ee,
    hemiGroundColor: 0x701a75,
    hemiIntensity: 0.7,
    keyLightColor: 0xe0f2fe,
    keyLightIntensity: 2.0,
    keyLightPosition: [6, 14, 9],
    rimLightColor: 0xe879f9,
    rimLightIntensity: 1.15,
    lightSquareColor: 0xcffafe,
    darkSquareColor: 0x1e1b4b,
    boardFrameColor: 0x0f0a24,
  },
  "ocean-sunset": {
    id: "ocean-sunset",
    label: "Ocean Sunset",
    description: "Golden horizon over calm ocean waters",
    backgroundColor: 0x2e1a36,
    fogColor: 0x6b2d46,
    fogNear: 20,
    fogFar: 58,
    ambientColor: 0xffedd5,
    ambientIntensity: 0.58,
    hemiSkyColor: 0xfb923c,
    hemiGroundColor: 0x0c4a6e,
    hemiIntensity: 0.8,
    keyLightColor: 0xfdba74,
    keyLightIntensity: 2.35,
    keyLightPosition: [-6, 10, -12],
    rimLightColor: 0x38bdf8,
    rimLightIntensity: 0.65,
    lightSquareColor: 0xfef3c7,
    darkSquareColor: 0x1e3a5f,
    boardFrameColor: 0x451a03,
  },
  "snow-peak": {
    id: "snow-peak",
    label: "Alpine Snow",
    description: "Crisp mountain clearing with frosted pines",
    backgroundColor: 0xcfe4f7,
    fogColor: 0xdbeafe,
    fogNear: 20,
    fogFar: 58,
    ambientColor: 0xffffff,
    ambientIntensity: 0.7,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x94a3b8,
    hemiIntensity: 0.9,
    keyLightColor: 0xf8fafc,
    keyLightIntensity: 2.2,
    keyLightPosition: [9, 15, 6],
    rimLightColor: 0x7dd3fc,
    rimLightIntensity: 0.6,
    lightSquareColor: 0xf8fafc,
    darkSquareColor: 0x475569,
    boardFrameColor: 0x334155,
  },
  "desert-dunes": {
    id: "desert-dunes",
    label: "Desert Dunes",
    description: "Warm sandstone plateau under golden dusk",
    backgroundColor: 0xd99b66,
    fogColor: 0xe2ab79,
    fogNear: 22,
    fogFar: 60,
    ambientColor: 0xfff7ed,
    ambientIntensity: 0.62,
    hemiSkyColor: 0xfef3c7,
    hemiGroundColor: 0x92400e,
    hemiIntensity: 0.82,
    keyLightColor: 0xfef08a,
    keyLightIntensity: 2.45,
    keyLightPosition: [11, 14, 5],
    rimLightColor: 0xf97316,
    rimLightIntensity: 0.5,
    lightSquareColor: 0xfef3c7,
    darkSquareColor: 0x9a3412,
    boardFrameColor: 0x78350f,
  },
};

export const ENVIRONMENT_LIST: ChessEnvironmentConfig[] = [
  CHESS_ENVIRONMENTS["classic-room"],
  CHESS_ENVIRONMENTS.space,
  CHESS_ENVIRONMENTS.park,
  CHESS_ENVIRONMENTS["cyber-neon"],
  CHESS_ENVIRONMENTS["ocean-sunset"],
  CHESS_ENVIRONMENTS["snow-peak"],
  CHESS_ENVIRONMENTS["desert-dunes"],
];