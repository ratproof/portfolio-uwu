import { useEffect, useState } from "react";
import { ArrowIcon, DiscordIcon, TelegramIcon, WspIcon } from "../components/icons";
import { useSocialBanner } from "../hooks/useSocialBanner";
import { avatarUrl, nameplateUrl, type LanyardData } from "../lib/lanyard";
import { socials, type SocialLink } from "../lib/social";

function IconFor({ name }: { name: string }) {
  if (name === "Discord") return <DiscordIcon />;
  if (name === "Telegram") return <TelegramIcon />;
  return <WspIcon />;
}

function SocialCard({ s, data }: { s: SocialLink; data: LanyardData | null }) {
  const banner = useSocialBanner(s);
  const [broken, setBroken] = useState(false);
  const user = s.profile ? data?.discord_user : undefined;

  const image = user ? avatarUrl(user) : (banner?.url ?? null);
  const wide = !user && banner?.fit === "cover";
  // The Discord avatar can be plain, so tint that card with your nameplate if you have one.
  const glow = (user && nameplateUrl(user)) || image;
  const handle = user ? (user.global_name ?? user.username) : s.handle;

  useEffect(() => {
    setBroken(false);
  }, [image]);

  return (
    <li>
      <a className="glass social" href={s.url} target="_blank" rel="noreferrer">
        <span className="social-art">
          {image && !broken ? (
            wide ? (
              <img className="social-banner" src={image} alt="" onError={() => setBroken(true)} />
            ) : (
              <>
                <img className="glow" src={glow ?? image} alt="" />
                <span className="social-pic">
                  <img src={image} alt="" onError={() => setBroken(true)} />
                  {user && data && <span className="dot" data-status={data.discord_status} />}
                </span>
              </>
            )
          ) : (
            <IconFor name={s.name} />
          )}
        </span>
        <span className="social-row">
          <span className="social-text">
            <span className="social-name">
              <b>{s.name}</b>
              {handle && <span>{handle}</span>}
            </span>
            <span>{s.description}</span>
          </span>
          <ArrowIcon />
        </span>
      </a>
    </li>
  );
}

export function Social({ data }: { data: LanyardData | null }) {
  return (
    <main className="page wrap">
      <header className="page-head">
        <h1>social</h1>
        <p>find me around the web</p>
      </header>
      <ul className="socials">
        {socials.map((s) => (
          <SocialCard key={s.url} s={s} data={data} />
        ))}
      </ul>
    </main>
  );
}
