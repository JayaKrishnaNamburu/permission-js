import type { CapabilitySpec } from '../lib/capabilities';

export function CapabilityRail({ items }: { items: CapabilitySpec[] }) {
  return (
    <div className="rail">
      <nav className="page rail__inner" aria-label="Capability index">
        <p className="rail__label">Index</p>
        <ol className="rail__channels">
          {items.map((spec) => (
            <li key={spec.capability}>
              <a
                className="rail__channel"
                href={`#${spec.capability}`}
                aria-label={`Jump to ${spec.name}`}
              >
                <span className="rail__channel-code">{spec.index}</span>
                <span className="rail__channel-name">{spec.shortName}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
