import { AGENTS } from "@voice/shared";
import Link from "next/link";

export default function Home() {
  return (
    <>
      <h1>Talk to an AI phone desk</h1>
      <p>
        A real-time voice agent answers, works out why you are calling, hands you to the right specialist and can
        bring in a person. Built with open-source speech models and free tiers.
      </p>
      <p><Link className="button" href="/call">Try a call</Link></p>
      {AGENTS.map((agent) => (
        <section className="card" key={agent.id}>
          <h2>{agent.displayName}</h2>
          <p>{agent.description}</p>
        </section>
      ))}
      <p className="muted">
        This is a public demo with mock data. Do not say or type real personal information: transcripts are stored
        for up to 7 days and free AI services may process them.
      </p>
    </>
  );
}
