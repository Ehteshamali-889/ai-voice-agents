const DESKS = [
  { id: "order_status", name: "Orders and tickets" },
  { id: "intake", name: "Bookings and support" },
  { id: "human", name: "A person" },
];

/** Shows who the caller is talking to: the front desk, or one of the lines behind it. */
export function Switchboard({ active }: { active: string | null }) {
  const node = (id: string, name: string) => (
    <div className={`desk${active === id ? " on" : ""}`} aria-current={active === id ? "true" : undefined}>
      <span className="lamp" aria-hidden="true" />
      {name}
    </div>
  );
  return (
    <div className="switchboard" role="group" aria-label="Who you are talking to">
      {node("receptionist", "Front desk")}
      <span className="trunk" aria-hidden="true" />
      <div className="lines">
        {DESKS.map((desk) => (
          <div key={desk.id}>{node(desk.id, desk.name)}</div>
        ))}
      </div>
    </div>
  );
}
