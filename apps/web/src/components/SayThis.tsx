const GROUPS = [
  {
    title: "Check an order",
    phrases: [
      ["Where is order 1001?", "Shipped"],
      ["Where is order 1002?", "Processing"],
      ["Where is order 1003?", "Delayed, offers a person"],
    ],
  },
  {
    title: "Check a ticket",
    phrases: [
      ["Check ticket 2001", "Open"],
      ["Check ticket 2002", "Urgent, offers a person"],
    ],
  },
  {
    title: "Book or report",
    phrases: [
      ["I want to book an appointment", "Asks name, phone, weekday and time"],
      ["My router is not working", "Logs a support issue"],
    ],
  },
  {
    title: "Anything else",
    phrases: [
      ["What can you do?", "Lists its services"],
      ["I want a real person", "Puts you on hold for an operator"],
      ["Thanks, goodbye", "Ends the call"],
    ],
  },
] as const;

/** The things the demo can answer. During a call, a press sends the sentence. */
export function SayThis({ onPick }: { onPick: ((text: string) => void) | null }) {
  return (
    <section aria-labelledby="say-this">
      <h2 id="say-this">What you can ask</h2>
      <p className="muted">{onPick ? "Say one, or press it to send it." : "Start a call, then say or press one."}</p>
      {GROUPS.map((group) => (
        <div key={group.title}>
          <h3>{group.title}</h3>
          <ul className="phrases">
            {group.phrases.map(([phrase, outcome]) => (
              <li key={phrase}>
                <button type="button" disabled={!onPick} onClick={() => onPick?.(phrase)}>
                  {phrase}
                </button>
                <span>{outcome}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
