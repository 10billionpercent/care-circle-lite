
import heartSvg from "@phosphor-icons/core/fill/heart-fill.svg?raw";

interface LogoProps {
  size?: number;
  accent?: string;
  background?: string;
}

const heartPath =
  heartSvg.match(/<path[^>]*d="([^"]+)"[^>]*\/?>/)?.[1] ?? "";

export function Logo({
  size = 64,
  accent = "#91A982",
  background = "#0B111B",
}: LogoProps) {
  return (
    <svg
  width={size}
  height={size}
  viewBox="0 0 256 256"
  xmlns="http://www.w3.org/2000/svg"
  className="shrink-0 block"
>
      <circle cx="128" cy="128" r="118" fill={accent} />

      <path
        d={heartPath}
        fill={background}
        transform="translate(51.2 51.2) scale(0.6)"
      />
    </svg>
  );
}

export const phosphorHeartPath =
  heartSvg.match(/<path[^>]*d="([^"]+)"[^>]*\/?>/)?.[1] ?? "";