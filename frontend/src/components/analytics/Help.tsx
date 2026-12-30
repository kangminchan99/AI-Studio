import { Tooltip } from '@base-ui/react/tooltip';
import { Info } from 'lucide-react';
import { useId, useRef, useState, type ReactNode } from 'react';
import './help.css';

export function Help({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const [mode, setMode] = useState<'auto' | 'touch' | null>(null);
  const open = mode !== null;
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const id = useId();
  const touch = useRef(false);
  return (
    <Tooltip.Root
      open={open}
      triggerId={id}
      onOpenChange={(next, details) => {
        // Browsers can synthesize mouseleave immediately after a touch.
        if (mode === 'touch' && details.reason === 'trigger-hover') return;
        if (details.reason === 'escape-key') details.event.preventDefault();
        setMode(next ? 'auto' : null);
      }}
    >
      <Tooltip.Trigger
        ref={setAnchor}
        type="button"
        id={id}
        aria-label={label + ' 도움말'}
        aria-describedby={open ? id + '-tip' : undefined}
        className="help-trigger"
        closeDelay={80}
        closeOnClick={false}
        onPointerDown={(event) => {
          touch.current = event.pointerType === 'touch';
        }}
        onClick={() => {
          setMode(touch.current ? (mode === 'touch' ? null : 'touch') : 'auto');
          touch.current = false;
        }}
      >
        <Info aria-hidden="true" />
      </Tooltip.Trigger>
      {/* Keep the popup inside the native dialog's top layer when the table is in a modal. */}
      <Tooltip.Portal container={anchor?.closest('dialog') ?? undefined}>
        <Tooltip.Positioner
          positionMethod="fixed"
          side="top"
          sideOffset={7}
          collisionPadding={12}
          className="help-layer"
        >
          <Tooltip.Popup role="tooltip" id={id + '-tip'} className="help-tip">
            <div className="help-body">
              <div className="help-title">{label}</div>
              {children}
            </div>
            <Tooltip.Arrow className="help-arrow" />
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
