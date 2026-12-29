import { CallPanel } from "@/components/CallPanel";

export default function CallPage() {
  return (
    <>
      <h1>Try a call</h1>
      <p className="lead">Speak or type to an AI front desk. Use made-up details only.</p>
      <CallPanel />
    </>
  );
}
