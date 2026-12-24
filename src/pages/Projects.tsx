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
    <article className={image ? "glass project" : "glass project wide"}>
      {image && <img className="glow" src={image} alt="" />}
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
          <dl className="stats">
            <div><dt>in the server</dt><dd>{nf.format(counts.members)}</dd></div>
            <div><dt><span className="dot" data-status="online" />online now</dt><dd>{nf.format(counts.online)}</dd></div>
          </dl>
        )}
        <div className="project-links">
          <a className="button" href={withProtocol(p.url)} target="_blank" rel="noreferrer">
            view project
          </a>
          <a className="button quiet" href={withProtocol(p.invite)} target="_blank" rel="noreferrer">
            join server
          </a>
        </div>
      </div>
      {image && (
        <a
          className="project-shot"
          href={withProtocol(p.url)}
          target="_blank"
          rel="noreferrer"
          tabIndex={-1}
          aria-hidden="true"
        >
          <img src={image} alt="" onError={() => setBroken(true)} />
          <ArrowIcon />
        </a>
      )}
    </article>
  );
}

export function Projects() {
  return (
    <main className="page wrap">
      <header className="page-head">
        <h1>projects</h1>
        <p>things i've built and run</p>
      </header>
      <div className="projects">
        {projects.map((p) => (
          <ProjectCard key={p.name} p={p} />
        ))}
      </div>
    </main>
  );
}
