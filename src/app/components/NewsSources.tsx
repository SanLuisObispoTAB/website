import Image from "next/image";
import Link from "next/link";
import { formatIssueDateShort, teamHref } from "../data/athletics-news";
import type { NewsPhoto } from "../data/news-photos";
import {
  type FollowLink,
  type SourceItem,
  isExternal,
} from "../data/news-sources";

// The pieces of /news and the team pages that come from somewhere other than
// the SLOHS newsletter (#299, #300): photos from our own library, links to
// other outlets' coverage, notes in our own words, and the standing list of
// places to follow the Tigers.

/** Two photos at the top of a week, each linked to its team's page. */
export function NewsPhotos({ photos }: { photos: NewsPhoto[] }) {
  if (photos.length === 0) return null;
  return (
    <div className="slotab-news-photos">
      {photos.map((p) => {
        const href = teamHref(p.slug);
        return (
          <figure key={p.photo} className="slotab-news-photo">
            <div className="slotab-news-photo-frame">
              <Image
                src={p.photo}
                alt={`SLO High ${p.label}`}
                fill
                sizes="(max-width: 700px) 100vw, 410px"
              />
            </div>
            <figcaption>
              {href ? <Link href={href}>{p.label}</Link> : p.label}
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}

/** "Also in the news": notes first (our words, with the source), then links
 *  out to other outlets' stories and videos. */
export function SourceList({
  items,
  title = "Also in the news",
  showDates = true,
}: {
  items: SourceItem[];
  title?: string;
  showDates?: boolean;
}) {
  if (items.length === 0) return null;
  const notes = items.filter((i) => i.kind === "note");
  const links = items.filter((i) => i.kind === "link");
  return (
    <aside className="slotab-news-also">
      <h3>{title}</h3>
      {notes.map((n) => (
        <p key={n.url + n.headline} className="slotab-news-note">
          <strong>{n.headline}.</strong> {n.body}{" "}
          <a
            href={n.url}
            target="_blank"
            rel="noopener noreferrer"
            className="slotab-news-link"
          >
            Source: {n.outlet}&nbsp;↗
          </a>
        </p>
      ))}
      {links.length > 0 && (
        <ul className="slotab-news-also-list">
          {links.map((l) => (
            <li key={l.url}>
              <span className="slotab-news-outlet">{l.outlet}</span>
              <a href={l.url} target="_blank" rel="noopener noreferrer">
                {l.headline}
              </a>
              <span className="slotab-news-meta">
                {[l.media === "video" ? "Video" : null, showDates ? formatIssueDateShort(l.date) : null]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

/** "Where to follow the Tigers", at the foot of /news. */
export function FollowList({ links }: { links: FollowLink[] }) {
  if (links.length === 0) return null;
  return (
    <ul className="slotab-news-follow">
      {links.map((f) => (
        <li key={f.url}>
          {isExternal(f.url) ? (
            <a href={f.url} target="_blank" rel="noopener noreferrer">
              {f.name}&nbsp;↗
            </a>
          ) : (
            <Link href={f.url}>{f.name}&nbsp;→</Link>
          )}
          <span>{f.about}</span>
        </li>
      ))}
    </ul>
  );
}
