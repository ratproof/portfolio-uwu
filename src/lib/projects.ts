export interface Project {
  name: string;
  description: string;
  url: string; // website
  invite: string; // Discord invite (https:// is added if missing)
  image?: string; // wide screenshot (a file in public/); without one the text gets the whole card
  icon?: string; // small logo next to the name (a file in public/, e.g. "/projects/x.webp", or a full link)
}

// Edit this list to add or change projects.
export const projects: Project[] = [
  {
    name: "stains",
    description: "my project. take a look at the site, or hop into the server.",
    url: "https://stains.bot/",
    invite: "discord.gg/stainsbot",
    icon: "/projects/stains-icon.webp",
    // Screenshot of the site. To update it, replace this file in public/projects/.
    image: "/projects/preview.webp",
  },
  {
    name: "numb",
    description: "an all-in-one discord bot. moderation, server protection and welcome messages, free to add.",
    url: "https://numb.best/",
    invite: "https://discord.gg/Ntqk6G8JYK",
    icon: "https://numb.best/logo.png",
  },
];

export function withProtocol(link: string): string {
  return /^https?:\/\//i.test(link) ? link : `https://${link}`;
}
