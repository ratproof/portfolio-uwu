import { useEffect, useState } from "react";
import { DiscordIcon, TelegramIcon, WspIcon } from "../components/icons";
import { useSocialBanner } from "../hooks/useSocialBanner";
import { avatarUrl, type LanyardData } from "../lib/lanyard";
import { socials, type SocialLink } from "../lib/social";

type User = LanyardData["discord_user"] | null;

function IconFor({ name }: { name: string }) {
  if (name === "Discord") return <DiscordIcon />;
  if (name === "Telegram") return <TelegramIcon />;
  return <WspIcon />;
}

function SocialRow({ s, user }: { s: SocialLink; user: User }) {
  const banner = useSocialBanner(s);
  const [broken, setBroken] = useState(false);
  const image = s.profile ? (user ? avatarUrl(user) : null) : (banner?.url ?? null);
  const handle = s.profile ? user?.global_name ?? user?.username : s.handle;

  useEffect(() => {
    setBroken(false);
  }, [image]);

  return (
    <li>
      <a href={s.url} target="_blank" rel="noreferrer">
        <span className="social-name">{s.name}</span>
        <span className="social-text">
          {handle && <b>{handle}</b>}
          <span>{s.description}</span>
        </span>
        <span className="social-image">
          {image && !broken ? (
            <img src={image} alt="" loading="lazy" onError={() => setBroken(true)} />
          ) : (
            <IconFor name={s.name} />
          )}
        </span>
      </a>
    </li>
  );
}

export function Social({ user }: { user: User }) {
  return (
    <section className="section wrap" id="social">
      <header className="section-head">
        <h2>social</h2>
        <p>find me around the web</p>
      </header>
      <ul className="socials">
        {socials.map((s) => (
          <SocialRow key={s.url} s={s} user={user} />
        ))}
      </ul>
    </section>
  );
}
