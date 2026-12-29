import { CallPanel } from "@/components/CallPanel";

export default function CallPage() {
  return (
    <>
      <h1>Try a call</h1>
      <p>Allow your microphone, or type. Try: “Where is order ORD-1003?”, “Book an appointment”, “I want a person”.</p>
      <p className="muted">Use made-up details only. Calls end after 5 minutes.</p>
      <CallPanel />
    </>
  );
}
