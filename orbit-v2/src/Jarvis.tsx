import { takeQuestion } from "./Weather";
import { settings } from "./settings";
import { useEffect, useRef, useState } from "react";
import { connection, enabled, request, useEntity, useSession } from "./ha";
import { Send, AudioLines } from "lucide-react";
type Event = {
  type: string;
  data?: {
    intent_output?: {
      conversation_id?: string;
      response?: { speech?: { plain?: { speech?: string } } };
    };
  };
};
type Appointment = { day: string; title: string; at: string; until: number };
export function Agenda() {
  const planner = useEntity(settings.planner);
  const events: Appointment[] = planner?.attributes.events || [];
  const fresh = planner && Date.now() - Date.parse(planner.state) < 2100000;
  return (
    <article className="panel">
      <h2>Coming up</h2>
      {!fresh ? (
        <p>Waiting for a current planner report.</p>
      ) : events.some((e) => e.until > Date.now() / 1000) ? (
        events
          .filter((e) => e.until > Date.now() / 1000)
          .map((e, i) => (
            <div className="record" key={i}>
              <span>{e.title}</span>
              <small>
                {e.day} · {e.at}
              </small>
            </div>
          ))
      ) : (
        <p>No upcoming events reported.</p>
      )}
    </article>
  );
}
export default function Jarvis() {
  const { write } = useSession(),
    [log, update] = useState<string[]>([]),
    [text, set] = useState(""),
    [busy, wait] = useState(false);
  const cancel = useRef<() => void>(() => {}),
    thread = useRef(""),
    box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!write) {
      wait(false);
      update([]);
      set("");
    }
    return () => {
      cancel.current();
      thread.current = "";
    };
  }, [write]);
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [log, busy]);
  useEffect(() => {
    if (write) {
      const q = takeQuestion();
      if (q) void ask(q);
    }
  }, [write]);
  async function ask(question: string) {
    const c = connection();
    if (!enabled() || !c || !question.trim() || busy) return;
    update((prev) => [...prev, question.trim()]);
    set("");
    wait(true);
    let done = false,
      stop: (() => Promise<void>) | undefined;
    function release() {
      done = true;
      clearTimeout(timer);
      stop?.().catch(() => {});
    }
    function finish(answer: string) {
      if (!done) {
        release();
        wait(false);
        update((prev) => [...prev, answer].slice(-40));
      }
    }
    const timer = setTimeout(
      () => finish("Timed out. Check Assist before repeating a command."),
      65000,
    );
    cancel.current = release;
    try {
      const list = await request<{ pipelines: { name: string; id: string }[] }>(
        { type: "assist_pipeline/pipeline/list" },
      );
      const options = list.pipelines.filter((p) => /\bjarvis\b/i.test(p.name));
      const pipeline =
        options.find((p) => p.name.toLowerCase() === "jarvis") ||
        (options.length === 1 ? options[0] : undefined);
      if (!pipeline) throw Error();
      if (done || !enabled()) return;
      stop = await c.subscribeMessage<Event>(
        (event) => {
          if (done) return;
          const out = event.data?.intent_output;
          if (event.type === "intent-end") {
            thread.current = out?.conversation_id || "";
            finish(
              out?.response?.speech?.plain?.speech ||
                "No spoken reply returned.",
            );
          }
          if (event.type === "error" || event.type === "run-end")
            finish("No reply. Check the selected Assist pipeline.");
        },
        {
          type: "assist_pipeline/run",
          pipeline: pipeline.id,
          start_stage: "intent",
          end_stage: "intent",
          input: { text: question.trim() },
          ...(thread.current ? { conversation_id: thread.current } : {}),
        },
        { resubscribe: false },
      );
      if (done) release();
    } catch {
      finish(
        "Cannot start Jarvis. Check the assistant name and access in Home Assistant.",
      );
    }
  }
  return (
    <div className="split">
      <article className="panel">
        <div className="line">
          <h2>
            <AudioLines />
            Jarvis
          </h2>
          <button
            disabled={busy && write}
            onClick={() => {
              thread.current = "";
              update([]);
              wait(false);
              set("");
            }}
          >
            New chat
          </button>
        </div>
        <div ref={box} role="log" className="chat">
          {!log.length && <p>How can I help?</p>}
          {log.map((v, i) => (
            <p key={i} className={i % 2 ? "reply" : "mine"}>
              {v}
            </p>
          ))}
          {busy && write && <small>Thinking…</small>}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(text);
          }}
        >
          <input
            value={text}
            maxLength={1000}
            aria-label="Message Jarvis"
            placeholder="Ask Jarvis"
            onChange={(e) => set(e.target.value)}
          />
          <button className="accent" disabled={!write || busy || !text.trim()}>
            <Send />
            Send
          </button>
        </form>
        <div className="wrap">
          {[
            "Morning briefing",
            "Weather today",
            "What’s playing?",
            "Solar advice",
          ].map((t) => (
            <button key={t} onClick={() => set(t)}>
              {t}
            </button>
          ))}
        </div>
        <small>
          {write
            ? "Messages go to live Assist and may operate devices."
            : "Waiting for Home Assistant."}
        </small>
      </article>
      <Agenda />
    </div>
  );
}
