import hofData from "../data/hof.json";

// The Hall of Fame Fund progress bar.
//
// WHY IT IS ITS OWN FILE
// Extracted from `HofFund` when the fund got its own donation page (#210).
// Two surfaces now show this figure — the band on `/hall-of-fame` and the
// campaign's donate page — and a hand-copied second bar is how one of them ends
// up publishing a number the other has already withdrawn.
//
// That is not hypothetical here: the whole point of the freshness gate below is
// that a raised total is a **dated claim**, not a fact (#188/#189). A figure
// older than `raisedStaleAfterDays` stops publishing and the bar falls back to
// the goal alone. If the donate page carried its own copy of that arithmetic
// and drifted by a line, the club could be asking for money under a frozen
// number on one page while the other had honestly stopped asserting it.
//
// Behaviour is unchanged from the version that lived in `HofFund` — same
// markup, same class names, same rounding.

type Fund = {
  goalDollars: number;
  raisedDollars: number;
  raisedAsOf: string;
  raisedStaleAfterDays?: number;
  goalLabel: string;
};

const MONEY = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** How many days old the raised figure is, as of this render.
 *
 *  Until #284 this was a module-level `BUILT_AT_MS`, so the figure aged only
 *  when the site redeployed. That was safe only because the events cron
 *  redeployed daily. The pages that show the thermometer now regenerate hourly
 *  (`revalidate`), and a module-level timestamp would freeze at the server
 *  instance's start, so the age is worked out per render. It lives outside the
 *  component because the React compiler rightly flags `Date.now()` in a render
 *  body as impure; this is a server component rendered once per regeneration,
 *  so impurity is exactly what's wanted. */
function ageInDays(ms: number): number {
  return (Date.now() - ms) / 86_400_000;
}

export default function HofThermometer() {
  const fund = hofData.fund as Fund;
  const hasGoal = fund.goalDollars > 0;
  // Only once there is a real target to measure against. See the note in
  // hof.json: an invented goal on a 501(c)(3) donation page is worse than none.
  if (!hasGoal) return null;

  const asOf = fund.raisedAsOf.trim();
  const asOfMs = asOf ? Date.parse(`${asOf}T12:00:00Z`) : NaN;
  const staleAfterDays = fund.raisedStaleAfterDays ?? 14;
  const ageDays = Number.isNaN(asOfMs) ? Infinity : ageInDays(asOfMs);
  // A figure is publishable only while it is both present and fresh.
  const hasRaisedFigure = !Number.isNaN(asOfMs) && ageDays <= staleAfterDays;
  const asOfLabel = Number.isNaN(asOfMs)
    ? ""
    : new Intl.DateTimeFormat("en-US", {
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      }).format(asOfMs);
  const pct = hasRaisedFigure
    ? Math.min(100, Math.round((fund.raisedDollars / fund.goalDollars) * 100))
    : 0;

  return (
    <div className="slotab-hof-goal">
      <div className="slotab-hof-goal-figures">
        {hasRaisedFigure ? (
          <>
            <strong>{MONEY.format(fund.raisedDollars)}</strong>
            <span>
              raised of {MONEY.format(fund.goalDollars)} {fund.goalLabel}
            </span>
          </>
        ) : (
          <>
            <strong>{MONEY.format(fund.goalDollars)}</strong>
            <span>the goal {fund.goalLabel}</span>
          </>
        )}
      </div>
      <div
        className="slotab-hof-goal-track"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={
          hasRaisedFigure
            ? `Hall of Fame fund progress: ${pct}% of goal`
            : "Hall of Fame fund progress: not yet published"
        }
      >
        <div className="slotab-hof-goal-fill" style={{ width: `${pct}%` }} />
      </div>
      <p className="slotab-hof-goal-asof">
        {hasRaisedFigure
          ? `As of ${asOfLabel}. Updated weekly.`
          : "The bar fills as gifts come in, updated weekly."}
      </p>
    </div>
  );
}
