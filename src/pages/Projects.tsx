import { useState } from "react";
import { ArrowIcon, StainIcon } from "../components/icons";
import { useServerCounts } from "../hooks/useServerCounts";
import { projects, withProtocol, type Project } from "../lib/projects";

const nf = new Intl.NumberFormat("en");

function ProjectCard({ p }: { p: Project }) {
  const [broken, setBroken] = useState(false);
  const [iconBroken, setIconBroken] = useState(false);
  const counts = useServerCounts(p.invite);
  const image = p.image && !broken ? p.image : null;

  return (
    <article className="project">
      {image && (
        <a className="project-shot" href={withProtocol(p.url)} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden="true">
          <img src={image} alt="" onError={() => setBroken(true)} />
          <ArrowIcon />
        </a>
      )}
      <div className="project-row">
        <div className="project-text">
          <h2>
            {p.icon && !iconBroken ? (
              <img src={p.icon} alt="" onError={() => setIconBroken(true)} />
            ) : (
              p.name === "stains" && <StainIcon />
            )}
            {p.name}
          </h2>
          <p>{p.description}</p>
          {counts && (
            <p className="counts">
              {nf.format(counts.members)} in the server
              <span className="dot" data-status="online" />
              {nf.format(counts.online)} online
            </p>
          )}
        </div>
        <div className="project-links">
          <a className="button" href={withProtocol(p.url)} target="_blank" rel="noreferrer">
            view project
          </a>
          <a className="button quiet" href={withProtocol(p.invite)} target="_blank" rel="noreferrer">
            join server
          </a>
        </div>
      </div>
    </article>
  );
}

export function Projects() {
  return (
    <main className="page">
      <header className="page-head">
        <h1>projects</h1>
      </header>
      <div className="projects">
        {projects.map((p) => (
          <ProjectCard key={p.name} p={p} />
        ))}
      </div>
    </main>
  );
}
