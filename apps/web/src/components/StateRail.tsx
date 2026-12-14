import type { CapabilitySpec } from '../lib/capabilities';
import type { ReadoutState } from '../lib/diagnostics';
import { stateLabel } from '../lib/diagnostics';
import { StateLamp } from './StateLamp';

export interface RailItem {
  spec: CapabilitySpec;
  state: ReadoutState;
}

export function StateRail({ items }: { items: RailItem[] }) {
  return (
    <div className="rail">
      <nav className="page rail__inner" aria-label="Capability status">
        <p className="rail__label">Status</p>
        <ol className="rail__channels">
          {items.map(({ spec, state }) => (
            <li key={spec.capability}>
              <a
                className="rail__channel"
                href={`#${spec.capability}`}
                aria-label={`${spec.name}: ${stateLabel(state)}`}
              >
                <span className="rail__channel-name">
                  <StateLamp state={state} />
                  {spec.shortName}
                </span>
                <span className={`rail__channel-state state-label--${state}`}>
                  {stateLabel(state)}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
