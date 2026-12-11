export type Category = "aperitivos" | "caracter" | "fuertes" | "refrescantes";

export type Spirit =
  | "rum"
  | "cognac"
  | "gin"
  | "scotch"
  | "rye"
  | "vodka"
  | "aquavit"
  | "bourbon"
  | "mezcal"
  | "clairin";

export type ServiceStyle =
  | "highball"
  | "stirred"
  | "shaken"
  | "punch"
  | "on-a-rock"
  | "flip"
  | "spritz"
  | "frozen";

export type GlassType = "coupe" | "highball" | "rocks" | "nick-and-nora" | "wine" | "spritz" | "hurricane";
export type IceType = "none" | "large-cube" | "rocks" | "crushed" | "pebbled";
export type FoamType = "egg-white" | "pineapple-froth" | "salt-topped";
export type Viscosity = "thin" | "medium" | "thick" | "syrupy";

export interface DrinkVisual {
  glassType: GlassType;
  liquidColor: string;
  liquidGradient?: string;
  opacity: number;
  iceType: IceType;
  foam?: FoamType;
  smoke?: boolean;
  straw?: boolean;
  garnish?: string;
  viscosity: Viscosity;
}

export type RnDStatus = "tested" | "partially-tested" | "specced" | "concept";

export type Region = "samana" | "tenares";

export interface DimensionalScores {
  boozy: number;
  refreshing: number;
  sweet: number;
  dry: number;
  bitter: number;
  tart: number;
  weight: number;
  complexity: number;
}

export interface Drink {
  id: number;
  name: string;
  subtitle: string;
  slug: string;
  category: Category;
  base: string;
  modifiers: string[];
  technique: string;
  serviceStyle: ServiceStyle;
  spirits: Spirit[];
  dimensions: DimensionalScores;
  status: RnDStatus;
  testedNotes?: string;
  openQuestions?: string;
  notes: string[];
  ingredients?: string[];
  instructions?: string[];
  story?: string;
  region?: Region;
  regionNote?: string;
  batchSpecs?: string;
  visual: DrinkVisual;
}

export type TechniqueCategory = "clarification" | "infusion" | "preparation";

export interface Technique {
  id: string;
  name: string;
  category: TechniqueCategory;
  usedIn: number[];
  keyNotes: string;
}

export interface RegionInfo {
  id: Region;
  name: string;
  drinkId: number;
  connection: string;
  keyIngredient: string;
  about: string;
}

export type InspirationPlatform = "instagram" | "tiktok" | "web" | "philosophy";

export type InspirationCategory = "bar" | "creator" | "philosophy";

export type InspirationBrandMark =
  | "botanical-crest"
  | "pearl"
  | "monogram-a"
  | "compass"
  | "coupe"
  | "flask"
  | "ferment"
  | "steaming-cup"
  | "brine-drop";

export interface Inspiration {
  name: string;
  handle?: string;
  url?: string;
  platform?: InspirationPlatform;
  category?: InspirationCategory;
  brandMark?: InspirationBrandMark;
  description: string;
  highlight?: string;
  techniques?: string[];
  keyInsight?: string;
}

export interface Decision {
  date: string;
  decision: string;
  rationale: string;
}

export interface SideProject {
  id: string;
  name: string;
  subtitle: string;
  status: RnDStatus;
  description: string;
  specs?: string[];
}
