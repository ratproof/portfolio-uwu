import { useEffect, useState } from "react";
import { DiscordIcon, TelegramIcon, WspIcon } from "../components/icons";
import { useSocialBanner } from "../hooks/useSocialBanner";
import { socials, type SocialLink } from "../lib/social";
import "../components/pages.css";

function IconFor({ name }: { name: string }) {
  if (name === "Discord") return <DiscordIcon />;
  if (name === "Telegram") return <TelegramIcon />;
  return <WspIcon />;
}

function SocialEntry({ s }: { s: SocialLink }) {
  const banner = useSocialBanner(s);
  const [broken, setBroken] = useState(false);
  const showImg = banner && !broken;

  useEffect(() => {
    setBroken(false);
  }, [banner?.url]);

  return (
    <article className="entry">
      <div className="entry-body">
        <h3 className="entry-title">
          <IconFor name={s.name} />
          {s.name}
        </h3>
        <p className="entry-handle">{s.handle}</p>
        <p className="entry-desc">{s.description}</p>
        <div className="entry-links">
          <a className="entry-primary" href={s.url} target="_blank" rel="noreferrer">
            open {s.name.toLowerCase()}
          </a>
        </div>
      </div>

      <div className="entry-media" data-fit={showImg ? banner.fit : undefined}>
        {showImg ? (
          <img src={banner.url} alt="" loading="lazy" onError={() => setBroken(true)} />
        ) : (
          <div className="entry-ph" aria-hidden="true">
            {s.name}
          </div>
        )}
      </div>
    </article>
  );
}

export function Social() {
  return (
    <main className="page">
      <h2 className="page-title">social</h2>
      <p className="page-sub">find me around the web</p>

      <div className="entries">
        {socials.map((link) => (
          <SocialEntry key={link.url} s={link} />
        ))}
      </div>
    </main>
  );
}
