import { useState } from 'react';
import { CHECKLIST, JUDGEMENTS, REVIEW_ENTRIES, type ChecklistEntry } from '../config/citationsChecklist';
import { REPO_URL } from '../config/site';
import { READING_LOG, SIM_EDITION, SIM_LAST_READ } from '../config/readingLog';
import { CITATIONS, simUrl } from '../config/thresholds';
import { WaiverSignLink } from './common/WaiverSignLink';
import {
  CLAIM_VERDICTS,
  CLAIM_VERDICT_LABEL,
  QUESTION_ANSWERS,
  QUESTION_ANSWER_LABEL,
  answerKey,
  countAnswered,
  earlierAnswers,
  emptyAnswers,
  formatAnswers,
  issueUrl,
  questionKey,
  type Answers,
  type ClaimVerdict,
  type QuestionAnswer,
} from '../domain/citationAnswers';
import { clearAnswers, loadAnswers, saveAnswers } from '../api/citationAnswers';
import { Panel } from './common/Panel';
import { SourceLink } from './common/SourceLink';
import { PageFoot } from './PageFoot';

/**
 * The verification checklist, as a page a jumper or instructor can actually
 * work through from a phone at the DZ.
 *
 * Each entry (config/citationsChecklist.ts) is a claim, what its source says,
 * and the questions a reader is asked to settle. The reader rules on the claim
 * and answers each question in place; the answers are kept in the browser as
 * they go (api/citationAnswers.ts), so a pass can be finished next weekend,
 * and leave as a prefilled GitHub issue or as copied text — the site is
 * static, so that is how a ruling reaches the repository.
 *
 * Nothing in the dashboard links here, and that is the point: there is no
 * "Source: LSPC Weather — app heuristic" line left to follow. A threshold no
 * published source sets does not raise a flag at all (thresholds.ts, rule 3),
 * so this page is reached from the footer link and read as a checklist someone
 * works through — not as a glossary the dashboard defers to mid-flag.
 */

interface Heuristic {
  id: string;
  what: string;
  value: string;
  where: string;
}

/** Numbers this dashboard invented that are still on screen. A threshold with
 *  no published source does not decide whether a flag appears or paint a
 *  figure in a warning colour; what is left asserts nothing — it sets the
 *  length of a bar — which is why the list is one row. */
const HEURISTICS: Heuristic[] = [
  {
    id: 'B1',
    what: 'Licensed surface-wind bar scale',
    value: '25 kt',
    where: 'Wind card, Licensed with a gust ceiling of your own and no wind limit: sets where the bar tops out. No flag, no band. (With no limit set the card draws no bar.)',
  },
];

/** Today as the date field's default, in the reviewer's own calendar. Only
 *  used when nothing is stored, so a saved date is never overwritten. */
function today(): string {
  const d = new Date();
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function CitationsPage(): JSX.Element {
  const [answers, setAnswers] = useState<Answers>(() => {
    const stored = loadAnswers();
    return stored.date ? stored : { ...stored, date: today() };
  });
  const [copied, setCopied] = useState<'copied' | 'failed' | null>(null);

  const update = (next: Answers): void => {
    setAnswers(next);
    saveAnswers(next);
  };
  const setClaim = (id: string, verdict: ClaimVerdict): void =>
    update({ ...answers, claims: { ...answers.claims, [id]: verdict } });
  const setQuestion = (
    id: string,
    index: number,
    patch: { answer?: QuestionAnswer; note?: string },
  ): void => {
    const key = questionKey(id, index);
    update({
      ...answers,
      questions: { ...answers.questions, [key]: { ...answers.questions[key], ...patch } },
    });
  };
  const reset = (): void => {
    if (!window.confirm('Clear every answer on this page?')) return;
    clearAnswers();
    setAnswers({ ...emptyAnswers(), date: today() });
  };
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(formatAnswers(answers, REVIEW_ENTRIES));
      setCopied('copied');
    } catch {
      setCopied('failed');
    }
  };

  const { answered, total } = countAnswered(answers, REVIEW_ENTRIES);
  const issue = issueUrl(REPO_URL, answers, REVIEW_ENTRIES);
  const exportText = formatAnswers(answers, REVIEW_ENTRIES);
  // One wiring for Part A and Part B: the panel differs by the entry's kind.
  const entryPanel = (item: ChecklistEntry): JSX.Element => (
    <ChecklistPanel
      key={item.id}
      item={item}
      answers={answers}
      onClaim={(v) => setClaim(answerKey(item), v)}
      onQuestion={(i, patch) => setQuestion(answerKey(item), i, patch)}
    />
  );

  return (
    <div className="app">
      <header className="app-head">
        <div>
          <h1>Citations to verify</h1>
          <p className="app-sub">
            What this dashboard claims, what the source says, and what you are asked to confirm ·{' '}
            <a href="#">back to the dashboard</a>
          </p>
        </div>
      </header>

      <p className="disclaimer">
        <strong>Each entry below is a claim the dashboard makes, what its source says, and the
        questions a reader is asked to settle.</strong>{' '}
        The USPA SIM sections were read at uspa.org (the {SIM_EDITION}) on {SIM_LAST_READ}; 14 CFR
        105.17 and 105.19, AIM 7-1-7, and FAA-P-8740-2 on 2026-09-23. The list at the end gives
        each source&rsquo;s last reading. The club&rsquo;s posted wind-limit tiers are a
        transcription of an undated photo of the sign. A reading is each source as served on one
        day, not an instructor&rsquo;s or S&amp;TA&rsquo;s sign-off, and knowing a rule is not knowing how
        this DZ applies it. Rule on each claim, answer its questions, and send the answers with the
        button below; they are kept in this browser until you do.
      </p>

      <Panel title="Your answers" subtitle={`${answered} of ${total} answered`}>
        <div className="cite-review">
          <label className="settings-field">
            <span className="settings-label">Reviewer</span>
            <input
              type="text"
              value={answers.reviewer}
              placeholder="name, and rating if any"
              onChange={(e) => update({ ...answers, reviewer: e.target.value })}
            />
          </label>
          <label className="settings-field">
            <span className="settings-label">Date</span>
            <input
              type="date"
              value={answers.date}
              onChange={(e) => update({ ...answers, date: e.target.value })}
            />
          </label>
        </div>
        <div className="cite-actions">
          {/* The site has no backend: the answers leave as a prefilled issue,
              which is the one write path a phone has into the repository
              without a client. Past ~8 KB of URL GitHub drops the body, so a
              long review is copied instead. */}
          {issue !== null ? (
            <a className="refresh-btn" href={issue} target="_blank" rel="noopener noreferrer">
              Send as a GitHub issue
            </a>
          ) : (
            <span className="muted small">
              Too long for a GitHub link — copy the answers, or select the text under
              &ldquo;Answers as text&rdquo;, and paste them into a new issue.
            </span>
          )}
          <button className="refresh-btn" type="button" onClick={() => void copy()}>
            Copy answers
          </button>
          <button className="refresh-btn" type="button" onClick={reset}>
            Clear answers
          </button>
          {/* A status region, so a screen reader hears the result of the
              copy rather than finding it by chance next to the button. */}
          <span className="muted small" role="status">
            {copied === 'copied' && 'Copied.'}
            {copied === 'failed' &&
              'Could not reach the clipboard — select the text under “Answers as text” and copy it by hand.'}
          </span>
        </div>
        {/* The same Markdown the buttons send, always on the page: the
            clipboard needs a permission some browsers withhold, and the issue
            link has a length limit, so the reader is never told to copy text
            that is not there. */}
        <details className="cite-export">
          <summary>Answers as text</summary>
          <textarea
            className="cite-note cite-export-text"
            readOnly
            aria-label="Answers as text"
            value={exportText}
          />
        </details>
      </Panel>

      <h2 className="cite-heading">Part A · the USPA and FAA claims</h2>
      <p className="muted small cite-intro">Ordered by what a jumper could act on.</p>

      {CHECKLIST.map(entryPanel)}

      <h2 className="cite-heading">Part B · instructor judgement, no lookup needed</h2>
      <p className="muted small cite-intro">
        Two things on the dashboard are its own rather than a source’s. One number invented for it is
        still on screen: not claimed to come from USPA or the FAA, and it triggers nothing — it only
        decides how long a bar is drawn. Worth a glance rather than a ruling. And two flags carry a
        level no source grades (B2, below): a call for an instructor, with no document to look up.
      </p>

      <Panel title="App thresholds" subtitle="not published limits">
        <div className="sky-scroll">
          <table className="aloft-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Threshold</th>
                <th>Value</th>
                <th>Where</th>
              </tr>
            </thead>
            <tbody>
              {HEURISTICS.map((h) => (
                <tr key={h.id}>
                  <td>{h.id}</td>
                  <td>{h.what}</td>
                  <td>{h.value}</td>
                  <td>{h.where}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small">
          Every wind flag fires at a published limit or not at all. The two flags that fire on a
          reported condition rather than on a number, the flight category (AIM 7-1-7) and an overcast
          layer (14 CFR 105.17), are B2’s.
        </p>
        <p className="muted small">
          The club waiver tiers (0–5 jumps: 15 mph wind / 16 mph gust · 6–10: 16/18 · 10–20: 18/19 ·
          21+: 18/20) are transcribed from the club’s posted policy and are <strong>not</strong> app
          heuristics: please confirm the transcription matches the current posted sign. It was made from this{' '}
          <WaiverSignLink />.
        </p>
      </Panel>

      {JUDGEMENTS.map(entryPanel)}

      <h2 className="cite-heading">How each source was read</h2>
      <p className="muted small cite-intro">
        Every section a citation on the dashboard links to, and every SIM part this page quotes, when
        it was last read, in which edition, and how. uspa.org names its online SIM only as the {SIM_EDITION}, and revises it within an
        edition; its list of change documents, when it loaded on 2026-10-10, held none for this
        edition, and an edit to the online text need not come with one. So each SIM
        part also carries a fingerprint of its text as it read that day, and a daily check compares
        the live page against it: a changed part fails the check, and is read again before its date
        moves. FAA-P-8740-2 is a copy in a FAASTeam event folder rather than a catalogue entry; if
        the link dies, the pamphlet is what to search for. None of this is a check by a person who
        holds the rating, which is what the answers above are for.
      </p>
      {/* A list, not a table: the "how" of a reading is a sentence, and
          four columns of sentences ran to two thousand pixels wide. */}
      <ul className="reading-log">
        {READING_LOG.map((r) => {
          // A SIM part only quoted here has no citation; its own anchor is
          // where the text was read.
          const url = r.kind === 'quoted' ? simUrl(r.simPart.section, r.simPart.anchor) : CITATIONS[r.citations[0]].url;
          return (
            <li key={r.section}>
              <a href={url} target="_blank" rel="noopener noreferrer">
                {r.section}
              </a>
              <span className="reading-log-when">
                {r.lastRead != null ? `last read ${r.lastRead}` : 'not read at the source'} · {r.edition}
              </span>
              <span className="muted small">
                {r.how}
                {r.simPart && (
                  <>
                    {' '}
                    (text fingerprint <code title={r.simPart.sha256}>{r.simPart.sha256.slice(0, 12)}</code>,{' '}
                    {r.simPart.chars.toLocaleString()} characters)
                  </>
                )}
                .
              </span>
            </li>
          );
        })}
      </ul>

      <PageFoot />
    </div>
  );
}

function ChecklistPanel({
  item,
  answers,
  onClaim,
  onQuestion,
}: {
  item: ChecklistEntry;
  answers: Answers;
  onClaim: (verdict: ClaimVerdict) => void;
  onQuestion: (index: number, patch: { answer?: QuestionAnswer; note?: string }) => void;
}): JSX.Element {
  const verdict = answers.claims[answerKey(item)];
  const earlier = earlierAnswers(answers, item);
  return (
    <Panel title={`${item.id} · ${item.title}`}>
      <p className="cite-quote">{item.claim}</p>
      <dl className="kv cite-kv">
        {item.value && (
          <>
            <dt>Value</dt>
            <dd>{item.value}</dd>
          </>
        )}
        <dt>Where</dt>
        <dd>{item.where}</dd>
        {item.kind !== 'judgement' && (
          <>
            <dt>Cites</dt>
            <dd>
              {item.sources.map((s, i) => (
                <span key={s.url}>
                  {i > 0 && ' · '}
                  <SourceLink citation={s} />
                </span>
              ))}
              {item.citesNote && <> — {item.citesNote}</>}
            </dd>
          </>
        )}
      </dl>
      {item.found && (
        <>
          <p className="cite-found-head">The source says (read in {item.found.read}):</p>
          <ul className="cite-found">
            {item.found.says.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </>
      )}

      {/* One verdict for the claim, then one answer per question: the two are
          different rulings, and one line under three questions muddled them. */}
      <div className="cite-answer">
        {earlier.length > 0 && (
          <p className="muted small">
            You answered an earlier wording of this entry ({earlier.map((w) => w.value).join('; ')}).
            Those answers are kept in this browser and go with the report under that figure; they are
            not shown below.
          </p>
        )}
        {/* A judgement entry (Part B) cites nothing: there is no citation to
            rule Correct or Wrong section, so only its questions are asked. */}
        {item.kind !== 'judgement' && (
          <>
            <p className="cite-answer-head">Your verdict on the claim:</p>
            <div className="cite-choices" role="radiogroup" aria-label={`Verdict on ${item.id}`}>
              {CLAIM_VERDICTS.map((v) => (
                <label key={v}>
                  <input
                    type="radio"
                    name={`claim-${item.id}`}
                    value={v}
                    checked={verdict === v}
                    onChange={() => onClaim(v)}
                  />
                  {CLAIM_VERDICT_LABEL[v]}
                </label>
              ))}
            </div>
          </>
        )}
        {item.asks.length > 0 && (
          <>
            <p className="cite-answer-head">{item.kind === 'judgement' ? 'Your call:' : 'Please confirm:'}</p>
            <ol className="cite-question">
              {item.asks.map((ask, i) => {
                // Stored under the answer key; the form's names stay on the id.
                const response = answers.questions[questionKey(answerKey(item), i)];
                const key = questionKey(item.id, i);
                return (
                  <li key={key}>
                    <p className="cite-question-text" id={`q-${key}-text`}>
                      Q{i + 1}. {ask}
                    </p>
                    <div
                      className="cite-choices"
                      role="radiogroup"
                      aria-labelledby={`q-${key}-text`}
                    >
                      {QUESTION_ANSWERS.map((a) => (
                        <label key={a}>
                          <input
                            type="radio"
                            name={`q-${key}`}
                            value={a}
                            checked={response?.answer === a}
                            onChange={() => onQuestion(i, { answer: a })}
                          />
                          {QUESTION_ANSWER_LABEL[a]}
                        </label>
                      ))}
                    </div>
                    <textarea
                      className="cite-note"
                      placeholder={
                        item.kind === 'judgement'
                          ? 'Notes — which level or which words, and why'
                          : 'Notes — what the DZ does, or what the source should say'
                      }
                      value={response?.note ?? ''}
                      aria-label={`${item.id} question ${i + 1} notes`}
                      onChange={(e) => onQuestion(i, { note: e.target.value })}
                    />
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </div>
    </Panel>
  );
}
