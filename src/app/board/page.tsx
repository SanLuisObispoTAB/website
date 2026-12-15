import Link from "next/link";
import PageHeader from "../components/PageHeader";
import { notificationConfig } from "../../lib/notification-config";
import { notifyConfigStatus } from "../../lib/notify-config";
import boardData from "../data/board.json";
import handoffData from "../data/board-handoff.json";

type Handoff = {
  id: string;
  year: string;
  role: string;
  role_slug: string;
  incumbent: string;
  completed_date?: string;
};

type RosterMember = { role: string; name: string; email?: string };

// Read the school year off the roster file rather than hardcoding it — the
// year and the names it labels have to move together, or the page asserts a
// roster that was never in office (see decision #86).
const BOARD_YEAR: string = boardData.year;

export const metadata = {
  title: "Board Hub — SLOTAB",
  robots: { index: false, follow: false },
};

// Required by the panel above. Without it Next prerenders this page and bakes
// the environment-variable state in at BUILD time, so the readout would keep
// saying "off" after someone had set the variables — the exact failure it
// exists to prevent, wearing a green tick.
export const dynamic = "force-dynamic";

function slugifyRole(role: string): string {
  return role
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/—/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Link to the Decap CMS admin in a new tab. Linking to plain /admin (no
// hash deep-link into the Handoff Notes collection) is a deliberate UX
// choice — opening in a new tab preserves the /board reading context
// while the outgoing officer writes their note. After GitHub login they
// click "Board Handoff Notes" in the Decap sidebar (one extra click).
const ADMIN_URL = "/admin";

export default function BoardHubPage() {
  // Read at request time, not build time — the whole point is to reflect what
  // Vercel currently holds, and a value baked into a static build would go
  // stale the moment someone sets a variable.
  const notificationStatus = notificationConfig();
  const notifyStatus = notifyConfigStatus();
  const roster = (boardData.members as RosterMember[]) ?? [];
  const handoffs = (handoffData.handoffs as Handoff[]) ?? [];

  // Group handoffs by role_slug for quick lookup.
  const handoffsByRole = new Map<string, Handoff[]>();
  for (const h of handoffs) {
    const list = handoffsByRole.get(h.role_slug) || [];
    list.push(h);
    handoffsByRole.set(h.role_slug, list);
  }

  return (
    <>
      <PageHeader kicker={`Board Only · ${BOARD_YEAR}`} title="Board Hub" />
      <section className="slotab-section">
        <div className="slotab-container">
          <div
            style={{
              background: "#fff8d1",
              border: "2px dashed var(--slotab-gold)",
              padding: "1rem 1.25rem",
              marginBottom: "1.5rem",
              fontSize: "0.95rem",
            }}
          >
            <strong>Organizational memory for SLOTAB&apos;s Board.</strong>
            <br />
            Every officer fills a structured handoff note at the end of
            their term. The new officer reads last year&apos;s before Day
            1.
            <br />
            <br />
            <strong style={{ color: "#9b2818" }}>
              ⚠ Never paste passwords, account numbers, donor lists, or
              other secrets here.
            </strong>{" "}
            This site is built from a public GitHub repo. Describe where
            secrets <em>live</em> (e.g. &ldquo;1Password vault, owner
            Trina&rdquo;) — not what they are.
          </div>

          {/* Big, unmissable CTA for outgoing officers. Opens /admin in a
              new tab; after GitHub login, click "Board Handoff Notes" in
              the Decap sidebar. */}
          <a
            href={ADMIN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="slotab-btn"
            style={{
              display: "block",
              textAlign: "center",
              padding: "1.1rem 1.5rem",
              fontSize: "1.05rem",
              marginBottom: "0.5rem",
            }}
          >
            ✎ Outgoing officer? Start your handoff →
          </a>
          <p
            style={{
              textAlign: "center",
              fontSize: "0.85rem",
              color: "#666",
              marginBottom: "2.5rem",
            }}
          >
            Opens the admin in a new tab. After GitHub login, click{" "}
            <em>Board Handoff Notes</em> in the sidebar.
          </p>

          <div
            className="slotab-section-title"
            style={{ textAlign: "left" }}
          >
            <span className="slotab-kicker">
              {roster.length} roles · {handoffs.length} handoff{" "}
              {handoffs.length === 1 ? "note" : "notes"}
            </span>
            <h2>Roles &amp; Handoff Notes</h2>
          </div>

          <div className="slotab-portal-table-wrap">
            <table className="slotab-portal-table">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Current officer ({BOARD_YEAR})</th>
                  <th>Handoff notes</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((m) => {
                  const slug = slugifyRole(m.role);
                  const notes = handoffsByRole.get(slug) || [];
                  return (
                    <tr key={slug}>
                      <td>
                        <strong>{m.role}</strong>
                      </td>
                      <td>{m.name}</td>
                      <td>
                        {notes.length > 0 ? (
                          <Link href={`/board/${slug}`}>
                            {notes.length} note
                            {notes.length === 1 ? "" : "s"} →
                          </Link>
                        ) : (
                          <span style={{ color: "#999" }}>
                            none yet ·{" "}
                            <a
                              href={ADMIN_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              add note →
                            </a>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div
            className="slotab-section-title"
            style={{ textAlign: "left", marginTop: "2.5rem" }}
          >
            <h2>Operations</h2>
          </div>
          <ul style={{ marginBottom: "2rem", lineHeight: 1.7 }}>
            <li>
              <Link href="/board/square-report">Donation report →</Link>{" "}
              <Link href="/board/donor-wall">Donor wall →</Link>{" "}
              <Link href="/board/cms-access">CMS access →</Link>{" "}
              <span style={{ color: "#666", fontSize: "0.9rem" }}>
                — how to invite a new editor; how a new editor gets into
                /admin.
              </span>
            </li>
            <li>
              <strong>Automatic emails:</strong> {notificationStatus.summary}
              <div style={{ color: "#666", fontSize: "0.9rem" }}>
                {notificationStatus.detail}
              </div>
            </li>
            <li>
              <Link href="/board/notify">Update email →</Link>{" "}
              <strong>Weekly &ldquo;notify me&rdquo; list:</strong>{" "}
              {notifyStatus.summary}
              <div style={{ color: "#666", fontSize: "0.9rem" }}>
                {notifyStatus.detail}
              </div>
            </li>
          </ul>

          <div
            className="slotab-btn-row"
            style={{
              justifyContent: "flex-end",
              marginTop: "2rem",
            }}
          >
            <form action="/api/board/logout" method="post">
              <button type="submit" className="slotab-btn outline">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
