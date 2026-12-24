import { useState } from "react";
import { StainIcon } from "../components/icons";
import { projects, withProtocol, type Project } from "../lib/projects";

function ProjectEntry({ p }: { p: Project }) {
  const [broken, setBroken] = useState(false);
  const [iconBroken, setIconBroken] = useState(false);

  return (
    <article className="project">
      <div className="project-text">
        <h3>
          {p.icon && !iconBroken ? (
            <img src={p.icon} alt="" onError={() => setIconBroken(true)} />
          ) : (
            <StainIcon />
          )}
          {p.name}
        </h3>
        <p>{p.description}</p>
        <div className="project-links">
          <a className="button" href={withProtocol(p.url)} target="_blank" rel="noreferrer">
            view project
          </a>
          <a className="text-link" href={withProtocol(p.invite)} target="_blank" rel="noreferrer">
            join server
          </a>
        </div>
      </div>
      {p.image && !broken && (
        <a
          className="project-shot"
          href={withProtocol(p.url)}
          target="_blank"
          rel="noreferrer"
          tabIndex={-1}
          aria-hidden="true"
        >
          <img src={p.image} alt="" loading="lazy" onError={() => setBroken(true)} />
        </a>
      )}
    </article>
  );
}

export function Projects() {
  return (
    <section className="section wrap" id="projects">
      <header className="section-head">
        <h2>projects</h2>
        <p>things i've built and run</p>
      </header>
      {projects.map((p) => (
        <ProjectEntry key={p.name} p={p} />
      ))}
    </section>
  );
}
