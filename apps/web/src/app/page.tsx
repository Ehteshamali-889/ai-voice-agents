import { AGENTS } from "@voice/shared";
import Link from "next/link";
import { Switchboard } from "@/components/Switchboard";

export default function Home() {
  return (
    <>
      <h1>Talk to an AI phone desk</h1>
      <p className="lead">
        It answers, works out why you are calling, connects you to the right specialist and can bring in a person.
      </p>
      <p>
        <Link className="button" href="/call">Try a call</Link>
      </p>
      <Switchboard active="receptionist" />
      <dl className="desks">
        {AGENTS.map((agent) => (
          <div key={agent.id}>
            <dt>{agent.displayName}</dt>
            <dd>{agent.description}</dd>
          </div>
        ))}
      </dl>
      <p className="muted">
        A public demo with mock data, built on open-source speech models and free tiers. Do not say or type real
        personal information: transcripts are stored for up to 7 days and free AI services may process them.
      </p>
    </>
  );
}
