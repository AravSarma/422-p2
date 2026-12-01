/**
 * Static club info shown on the public hub (FR-02).
 *

 */
export interface SocialLink {
  label: string;
  href: string;
  description: string;
}

export const SOCIAL_LINKS: SocialLink[] = [
  {
    label: "Discord",
    href: "https://discord.gg/bVu8sgHext",
    description: "Chat, find games, and get meeting reminders",
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/uo_chessclub/",
    description: "Photos and event announcements",
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/uo-chess-club/",
    description: "Club news, officer updates, and alumni connections",
  },
  {
    label: "Lichess Team",
    href: "https://lichess.org/team/REPLACE_ME",
    description: "Play club arenas online",
  },
  {
    label: "Chess.com Club",
    href: "https://www.chess.com/club/REPLACE_ME",
    description: "Online club matches and puzzles",
  },
  {
    label: "UO Engage",
    href: "https://uoregon.campuslabs.com/engage/organization/REPLACE_ME",
    description: "Official student organization page",
  },
];

export const CLUB_NAME = "Emerald City Chess Club";
export const CLUB_TAGLINE =
  "University of Oregon's home for chess — every skill level welcome, no experience needed.";

/** UO email rule shared by the registration and RSVP forms (FR-04). */
export const UO_EMAIL_PATTERN = /^[^\s@]+@uoregon\.edu$/i;

/**
 * Feature switches for UI whose backend support isn't finished yet.
 * Flip to `true` once the matching API route exists.
 */
export const FEATURES = {
  /** FR-14 — needs `POST /api/events/:id/rsvp` and `rsvp_count` on events. */
  rsvp: false,
} as const;

/** Events stay listed as "upcoming" for this long after they start. */
export const EVENT_GRACE_MS = 3 * 60 * 60 * 1000;
