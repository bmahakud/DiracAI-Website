"use client";

import { Linkedin } from "lucide-react";
import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { cn } from "@/lib/utils";
import styles from "./visionaries-carousel.module.css";
import profiles from "./visionaries-profiles.json";

interface PublicProfile {
  id: string;
  name: string;
  designation?: string;
  image?: string;
  linkedin?: string;
}

function EmployeeCard({ employee, eager, copy = false }: {
  employee: PublicProfile;
  eager: boolean;
  copy?: boolean;
}) {
  const cardRef = useRef<HTMLLIElement>(null);
  const detailsId = useId();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !cardRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  function toggleDetails(event: MouseEvent<HTMLButtonElement>) {
    const pointerType = (event.nativeEvent as PointerEvent).pointerType;
    if (event.detail === 0 || pointerType === "touch" || pointerType === "pen" || window.matchMedia("(hover: none)").matches) {
      setOpen(value => !value);
    }
  }

  return (
    <li
      ref={cardRef}
      className={styles.card}
      data-open={open}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      {employee.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={employee.image}
          alt=""
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={event => { event.currentTarget.hidden = true; }}
          className={styles.photo}
        />
      )}
      <button
        type="button"
        className={styles.reveal}
        aria-label={employee.name}
        aria-describedby={employee.designation ? detailsId : undefined}
        tabIndex={copy ? -1 : undefined}
        onClick={toggleDetails}
      />
      <div className={styles.overlay}>
        <div className={styles.details}>
          <p className="break-words text-xs font-semibold leading-tight">{employee.name}</p>
          {employee.designation && (
            <p id={detailsId} className="break-words text-[10px] leading-tight">{employee.designation}</p>
          )}
        </div>
      </div>
      {employee.linkedin && (
        <a
          href={employee.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={copy ? -1 : undefined}
          aria-label={`${employee.name} on LinkedIn (opens in a new tab)`}
          className={styles.linkedin}
        >
          <Linkedin aria-hidden="true" className="size-[18px]" />
        </a>
      )}
    </li>
  );
}

const pixelsPerSecond = 54;

const VisionariesRow = memo(function VisionariesRow({
  row,
}: {
  row: number;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const originalRef = useRef<HTMLUListElement>(null);
  const [loop, setLoop] = useState({ distance: 0, copies: 0 });
  const ordered = useMemo(() => {
    const sequence = row === 1 ? [...profiles].reverse() : profiles;
    const offset = [0, Math.floor(sequence.length / 3), 1][row];
    return [...sequence.slice(offset), ...sequence.slice(0, offset)];
  }, [row]);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const original = originalRef.current;
    if (!viewport || !original) return;

    // Leave a full viewport of cards after the track travels one sequence.
    const measure = () => {
      const distance = original.getBoundingClientRect().width;
      if (!distance) return;
      const copies = Math.max(1, Math.ceil(viewport.getBoundingClientRect().width / distance));
      setLoop(previous => previous.distance === distance && previous.copies === copies
        ? previous
        : { distance, copies });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(original);
    return () => observer.disconnect();
  }, []);

  const trackStyle = {
    "--duration": `${loop.distance / pixelsPerSecond}s`,
    "--travel": `${-loop.distance}px`,
  } as CSSProperties;

  return (
    <div
      ref={viewportRef}
      className={styles.viewport}
      role="group"
      aria-label={`Employee carousel row ${row + 1}`}
      tabIndex={0}
      onBlur={event => {
        const viewport = event.currentTarget;
        if (viewport.scrollLeft && !viewport.contains(event.relatedTarget) &&
            !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          viewport.scrollLeft = 0;
        }
      }}
    >
      <div className={cn(styles.track, loop.copies > 0 && styles.moving)} style={trackStyle}>
        <ul ref={originalRef} className={styles.cards}>
          {ordered.map((employee, index) => (
            <EmployeeCard key={employee.id} employee={employee} eager={index < 15} />
          ))}
        </ul>
        {Array.from({ length: loop.copies }, (_, index) => (
          <ul key={index} className={cn(styles.cards, styles.copy)} aria-hidden="true">
            {ordered.map(employee => <EmployeeCard key={employee.id} employee={employee} eager={false} copy />)}
          </ul>
        ))}
      </div>
    </div>
  );
});

export default function VisionariesCarousel() {
  const [paused, setPaused] = useState(false);

  return (
    <div className={styles.carousel} data-paused={paused}>
      <label className={styles.pause}>
        <input type="checkbox" checked={paused} onChange={event => setPaused(event.target.checked)} />
        Pause photo animation
      </label>
      <div className={styles.rows} role="region" aria-label="DiracAI employees" aria-roledescription="carousel">
        {[0, 1, 2].map(row => <VisionariesRow key={row} row={row} />)}
      </div>
    </div>
  );
}
