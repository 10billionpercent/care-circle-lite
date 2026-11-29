import { useState } from "react";
import { HeartIcon } from "@phosphor-icons/react";

const GREETINGS = [
  "A LITTLE MOMENT FOR YOU",
  "HEY, YOU LOVELY HUMAN",
  "A NOTE JUST FOR YOU",
  "YOU DESERVE A SOFT MOMENT",
  "A LITTLE LOVE, YOUR WAY",
  "HELLO, HEART OF GOLD",
  "A GENTLE REMINDER",
  "SENDING YOU A LITTLE WARMTH",
  "HEY, YOU",
  "TAKE A BREATH",
  "A MOMENT OF KINDNESS",
  "YOU'RE DOING JUST FINE",
  "HERE'S A LITTLE SUNSHINE",
  "A SMALL NOTE OF CARE",
  "PAUSE. THIS ONE'S FOR YOU",
  "WITH A LITTLE EXTRA LOVE",
  "A FRIENDLY HELLO",
  "YOU MATTER, TOO",
  "A LITTLE SPACE TO BREATHE",
  "TODAY, BE KIND TO YOURSELF",
];

interface EncouragementCardProps {
  message: string;
  accent?: string;
}

export function EncouragementCard({
  message,
  accent = "#91A982",
}: EncouragementCardProps) {
  const [greeting] = useState(
    () => GREETINGS[Math.floor(Math.random() * GREETINGS.length)],
  );

  return (
    <section
      className="rounded-2xl border border-border p-5 sm:p-7"
      style={{ "--card-accent": accent } as React.CSSProperties}
    >
      {/* Eyebrow */}
      <div className="mb-4 flex items-center gap-2.5">
        <HeartIcon
          size={13}
          weight="fill"
          className="shrink-0"
          style={{ color: "var(--card-accent)" }}
        />

        <span
          className="font-sans text-[10px] font-semibold tracking-[0.16em]"
          style={{ color: "var(--card-accent)" }}
        >
          {greeting}
        </span>

        <HeartIcon
          size={13}
          weight="fill"
          className="shrink-0"
          style={{ color: "var(--card-accent)" }}
        />
      </div>

      {/* AI encouragement */}
      <p className="font-display text-xl leading-relaxed text-text-primary sm:text-2xl">
        {message}
      </p>
    </section>
  );
}