export type PopType = "Can" | "Fountain" | "Glass Bottle" | "Plastic Bottle";

export type PopTemp = "warm" | "room" | "cool" | "chilled" | "frozen";

export const POP_TEMP_OPTIONS: { value: PopTemp; emoji: string; label: string }[] = [
  { value: "warm", emoji: "🌡️", label: "warm" },
  { value: "room", emoji: "🌤️", label: "room" },
  { value: "cool", emoji: "🍃", label: "cool" },
  { value: "chilled", emoji: "❄️", label: "chilled" },
  { value: "frozen", emoji: "🧊", label: "frozen" },
];

export function popTempEmoji(temp: string | null | undefined): string | null {
  if (!temp) return null;
  return POP_TEMP_OPTIONS.find((o) => o.value === temp)?.emoji ?? null;
}

export type AvatarType =
  | "can"
  | "fountain"
  | "bottle"
  | "bubble"
  | "star"
  | "cloud"
  | "cat"
  | "rainbow"
  | "mermer";

export type AvatarConfig = {
  type: AvatarType;
  color: string;
  eyeColor: string;
  mouthColor: string;
  labelColor?: string;
  // cat
  catColorLight?: string;
  catColorDark?: string;
  // rainbow
  rainbowColor1?: string;
  rainbowColor2?: string;
  // mermer
  hairColor?: string;
  shellColor?: string;
  lipsColor?: string;
  flowerColor?: string;
};

export type Profile = {
  id: string;
  display_name: string;
  friend_code: string;
  avatar_url: string | null;
  avatar_config: AvatarConfig | null;
};

export type PopFlavor = {
  id: string;
  name: string;
  is_diet?: boolean;
  created_at?: string;
};

export type FountainSpot = {
  id: string;
  name: string;
};

export type PopLike = {
  user_id: string;
  pop_id: string;
};

export type PopComment = {
  id: string;
  user_id: string;
  pop_id: string;
  text: string;
  created_at: string;
  profiles?: Pick<Profile, "display_name">;
};

export type PopLog = {
  id: string;
  user_id: string;
  squad_id: string | null;
  drank_at: string;
  flavor: string;
  flavor_id: string | null;
  edition: string | null;
  type: PopType;
  location: string | null;
  location_id: string | null;
  crispy: number;
  syrup: number;
  hit: number;
  temp: PopTemp | null;
  image_url: string | null;
  notes: string | null;
  is_backfill: boolean;
  created_at: string;
  profiles?: Profile; // joined
  pop_likes?: PopLike[];
  pop_comments?: PopComment[];
};

export type SquadMember = {
  squad_id: string;
  user_id: string;
  joined_at: string;
  profiles: Profile;
};

export type UserBadgeAward = {
  user_id: string;
  badge_id: string;
  count: number;
  first_earned_at: string;
  updated_at: string;
};
