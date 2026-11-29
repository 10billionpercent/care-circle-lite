
import { phosphorHeartPath } from "../components/Logo";

export function createFaviconSvg(accent: string, background: string) {
  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
      <circle cx="128" cy="128" r="128" fill="${accent}" />

      <path
        d="${phosphorHeartPath}"
        fill="${background}"
        transform="translate(51.2 51.2) scale(0.6)"
      />
    </svg>
  `.trim();
}

export function updateFavicon(accent: string, background: string) {
  const svg = createFaviconSvg(accent, background);
  const blob = new Blob([svg], { type: "image/svg+xml" });
  const url = URL.createObjectURL(blob);

  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');

  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }

  const previousUrl = link.href.startsWith("blob:")
    ? link.href
    : null;

  link.href = url;

  if (previousUrl) {
    URL.revokeObjectURL(previousUrl);
  }
}
