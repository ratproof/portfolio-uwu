import { useState } from "react";
import { StainIcon } from "../components/icons";
import { projects, withProtocol, type Project } from "../lib/projects";
import "../components/pages.css";

function ProjectEntry({ p }: { p: Project }) {
  const [broken, setBroken] = useState(false);
  const [iconBroken, setIconBroken] = useState(false);

  return (
    <article className="entry">
      <div className="entry-body">
        <h3 className="entry-title">
          {p.icon && !iconBroken ? (
            <img className="entry-icon" src={p.icon} alt="" onError={() => setIconBroken(true)} />
          ) : (
            <StainIcon />
          )}
          {p.name}
        </h3>
        <p className="entry-desc">{p.description}</p>
        <div className="entry-links">
          <a className="entry-primary" href={withProtocol(p.url)} target="_blank" rel="noreferrer">
            view project
          </a>
          <a className="entry-secondary" href={withProtocol(p.invite)} target="_blank" rel="noreferrer">
            join server
          </a>
        </div>
      </div>

      <div className="entry-media" data-pos="top">
        {p.image && !broken ? (
          <img src={p.image} alt="" loading="lazy" onError={() => setBroken(true)} />
        ) : (
          <div className="entry-ph" aria-hidden="true">
            {p.name}
          </div>
        )}
      </div>
    </article>
  );
}

export function Projects() {
  return (
    <main className="page">
      <h2 className="page-title">projects</h2>
      <p className="page-sub">things i've built and run</p>

      <div className="entries">
        {projects.map((p) => (
          <ProjectEntry key={p.name} p={p} />
        ))}
      </div>
    </main>
  );
}
