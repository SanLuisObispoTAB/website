import Link from "next/link";
import PageHeader from "../components/PageHeader";
import { NewsRecap } from "../components/AthleticsNews";
import { FollowList, NewsPhotos, SourceList } from "../components/NewsSources";
import WrapFeature from "../components/WrapFeature";
import {
  NEWS_ISSUES,
  formatIssueDate,
  formatIssueDateShort,
  issueAnchor,
} from "../data/athletics-news";
import { photosForIssues } from "../data/news-photos";
import { FOLLOW_LINKS, sourcesByIssue } from "../data/news-sources";

// Shows something that depends on today's date, so it regenerates hourly
// instead of waiting for a deploy (#284). See src/app/data/event-dates.ts.
export const revalidate = 3600;

export const metadata = {
  title: "Tiger News — SLOTAB",
  description:
    "Weekly SLO High Tiger athletics recaps from the SLOHS newsletter, with photos, links to other coverage of the Tigers, and where to follow them.",
};

export default function NewsPage() {
  const photos = photosForIssues(NEWS_ISSUES);
  const { since, byIssue } = sourcesByIssue(NEWS_ISSUES);
  return (
    <>
      <PageHeader kicker="Athletics News · This Season" title="Tiger News" />
      <section className="slotab-section">
        <div className="slotab-container">
          <div
            className="slotab-prose"
            style={{ textAlign: "center", marginBottom: "2.5rem" }}
          >
            <p style={{ margin: 0 }}>
              Each week the SLO High athletic department shares how our teams
              did in the SLOHS newsletter. We post those recaps here, in the
              department&apos;s own words, with links to other coverage of the
              Tigers and <a href="#follow">where to follow them</a>. For game
              times and locations, see{" "}
              <Link href="/upcoming">
                Upcoming Events
              </Link>
              .
            </p>
          </div>

          <WrapFeature />

          {NEWS_ISSUES.length > 1 && (
            <nav className="slotab-news-weeks" aria-label="Jump to a week">
              {NEWS_ISSUES.map((issue) => (
                <a key={issue.date} href={`#${issueAnchor(issue.date)}`}>
                  {formatIssueDateShort(issue.date)}
                </a>
              ))}
            </nav>
          )}

          <div className="slotab-news-issues">
            {since.length > 0 && (
              <section className="slotab-news-issue" id="since">
                <header className="slotab-news-issue-head">
                  <span className="slotab-kicker">Since the last newsletter</span>
                  <h2>More Tiger news</h2>
                </header>
                <SourceList items={since} title="In the news" />
              </section>
            )}
            {NEWS_ISSUES.map((issue) => (
              <article
                key={issue.date}
                id={issueAnchor(issue.date)}
                className="slotab-news-issue"
              >
                <header className="slotab-news-issue-head">
                  <span className="slotab-kicker">Week of</span>
                  <h2>{formatIssueDate(issue.date)}</h2>
                  <p className="slotab-news-source">
                    From the {issue.title}
                  </p>
                </header>

                <NewsPhotos photos={photos.get(issue.date) ?? []} />

                {issue.items.length > 0 ? (
                  issue.items.map((item, i) => (
                    <NewsRecap key={`${item.heading}-${i}`} item={item} />
                  ))
                ) : (
                  <p className="slotab-news-recap slotab-news-empty">
                    No team recaps in this week&apos;s newsletter.
                  </p>
                )}

                <SourceList items={byIssue.get(issue.date) ?? []} />

                {issue.notices?.map((n) => (
                  <aside key={n.title} className="slotab-news-notice">
                    <h3>{n.title}</h3>
                    <p>{n.body}</p>
                    {n.links && n.links.length > 0 && (
                      <ul>
                        {n.links.map((l) => (
                          <li key={l.url}>
                            <a
                              href={l.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="slotab-news-link"
                            >
                              {l.label} ↗
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </aside>
                ))}
              </article>
            ))}
          </div>

          {FOLLOW_LINKS.length > 0 && (
            <section id="follow" className="slotab-news-follow-wrap">
              <div className="slotab-section-title">
                <span className="slotab-kicker">More Tiger coverage</span>
                <h2>Where to follow the Tigers</h2>
              </div>
              <FollowList links={FOLLOW_LINKS} />
              <p className="slotab-news-follow-note">
                Team pages link their own team sites and accounts where they
                have them.
              </p>
            </section>
          )}
        </div>
      </section>
    </>
  );
}
