import { discordProfileUrl } from "../config";

export type SocialLink = {
  name: string;
  handle?: string;
  url: string;
  description: string;
  /** Static picture (a link, or a file in public/). Shown as a wide banner, or as a small square with `square`. */
  image?: string;
  square?: boolean;
  /** Fetch a live banner/icon at runtime via the /api proxies. */
  fetch?: "discord" | "telegram";
  /** Invite code (discord) or @username without @ (telegram). */
  fetchId?: string;
  /** Take the handle and picture from your live Discord profile. */
  profile?: boolean;
};

export const socials: SocialLink[] = [
  {
    name: "wsp",
    handle: "@21",
    url: "https://wsp.baby/21",
    description: "bright dreams on wsp.baby",
    image: "https://wsp.baby/embeds/og/21",
  },
  {
    name: "vyrn",
    handle: "/1",
    url: "https://vyrn.lol/1",
    description: "first & only 1 letter page",
    image: "/social/vyrn.webp",
    square: true,
  },
  {
    name: "Telegram",
    handle: "@evictionletter",
    url: "https://t.me/evictionletter",
    description: "channel & updates",
    fetch: "telegram",
    fetchId: "evictionletter",
  },
  {
    name: "Discord",
    url: discordProfileUrl,
    description: "add me or send a message",
    profile: true,
  },
];
