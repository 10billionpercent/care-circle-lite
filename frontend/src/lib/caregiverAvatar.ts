import calendula from "../assets/calendula.png";
import camellia from "../assets/camellia.png";
import chamomile from "../assets/chamomile.png";
import lilyOfTheValley from "../assets/lily_of_the_valley.png";
import tigerLily from "../assets/tiger_lily.png";
import violet from "../assets/violet.png";

const FLOWERS = [
  { name: "Calendula", src: calendula },
  { name: "Camellia", src: camellia },
  { name: "Chamomile", src: chamomile },
  { name: "Lily of the Valley", src: lilyOfTheValley },
  { name: "Tiger Lily", src: tigerLily },
  { name: "Violet", src: violet },
] as const;

const CAREGIVER_FLOWERS: Record<string, string> = {
  "tohru honda": chamomile,
  "yuki sohma": violet,
  "machi kuragi": lilyOfTheValley,
  "ayame sohma": tigerLily,
  "akito sohma": camellia,
  "kyo sohma": calendula,
};

/**
 * Returns a consistent fallback flower for unknown caregivers.
 * The hash makes the selection pseudo-random but stable for a given name,
 * so the avatar doesn't change on every React render.
 */
function getFallbackFlower(name: string) {
  let hash = 0;

  for (const char of name) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }

  return FLOWERS[hash % FLOWERS.length];
}

export function getCaregiverAvatar(name: string) {
  const normalizedName = name.trim().toLowerCase();

  const mappedFlower = CAREGIVER_FLOWERS[normalizedName];

  if (mappedFlower) {
    const flower = FLOWERS.find((flower) => flower.src === mappedFlower)!;

    return {
      src: mappedFlower,
      flower: flower.name,
    };
  }

  const fallback = getFallbackFlower(normalizedName);

  return {
    src: fallback.src,
    flower: fallback.name,
  };
}

/**
 * Preloads and decodes all caregiver avatars in the background.
 * This helps prevent images from flickering when the dropdown
 * is opened for the first time.
 */
export function preloadCaregiverAvatars() {
  FLOWERS.forEach(({ src }) => {
    const image = new Image();

    image.src = src;
    image.decode().catch(() => {});
  });
}