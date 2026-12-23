import type { Concept } from "@/lib/studio/story";

// Draw the planned opening with a few safe primitives. No model-provided markup or preview render.
export function Storyboard({ concept }: { concept: Concept }) {
  const shot = concept.shots[0];
  const scene = [concept.title, shot.action, shot.setting].join(" ");
  const host = shot.presenter || /presenter|creator|host|speaks to/i.test(scene);
  const hands = !host && /hands?|fingers?|pick(s|ed)? up|pour|hold(s|ing)?/i.test(scene);
  const zoom = /close|detail|macro|texture|tight|zoom/i.test(scene);
  const outside = /park|outdoor|garden|mountain|forest|beach|street|road/i.test(scene);
  const room = /room|window|house|kitchen|home|bath|studio|café|cafe|desk/i.test(scene);
  const x = host ? 154 : hands ? 116 : 105;
  const size = host ? 0.68 : zoom ? 1.38 : hands ? 0.9 : 1;
  const drink = /pour|drink|coffee|glass|iced|beverage|juice/i.test(scene);
  const box = /box|carton|packag|case/i.test(scene);
  const car = /car\b|vehicle|suv|sedan|wheel/i.test(scene);
  return (
    <svg
      className="storySketch"
      viewBox="0 0 210 110"
      fill="none"
      stroke="#45423f"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g stroke="#c5bfb8">
        {outside ? (
          <path d="M0 72 49 29l26 22L135 12l75 50M140 38l42-18m-12 9 5-10M0 77h210" />
        ) : room ? (
          <path d="M18 84V9h63v75M18 49h63M49 9v75m-32-9 25-26m-14 25 13-13M168 77v-48h42M168 51h42" />
        ) : (
          <path d="M0 68Q35 76 44 37T107 0M147 110q-8-47 63-61" />
        )}
        <path d="M0 85h210M0 91h210" />
      </g>
      {host && (
        <g>
          <path fill="#363331" d="M46 65Q32 21 56 14q29-10 36 22l7 29z" />
          <path fill="white" d="M29 110q1-43 16-48l15-6v-8h15v9l14 3q14 3 24 50z" />
          <path fill="#fffcf7" d="M49 34q11-1 20-15 4 12 14 15l-2 11q-5 12-14 11t-15-13z" />
          <path d="M58 36h3m11 0h3m-8 1-2 5h3m-5 4q4 4 9 0M53 59q13 16 27 0M45 80l1 30m41-29 1 29M46 88h41M46 95h41M46 102h41" />
          <path fill="white" d="M90 94l29-23 5-10 8-3-4 8 16-2q6 1-4 10l-14 4-23 26z" />
        </g>
      )}
      <g transform={"translate(" + x + " 85) scale(" + size + ")"}>
        <ellipse cy="2" rx={car ? 63 : 33} ry="4" fill="#dad3ca" stroke="none" />
        {car ? (
          <>
            <path fill="#fac5ad" d="M-58-5v-15l22-6 16-15h40l19 16 19 8v12Z" />
            <path fill="white" d="M-27-26l12-12h32l14 12Z" />
            <circle cx="-35" cy="-6" r="10" fill="#383532" />
            <circle cx="35" cy="-6" r="10" fill="#383532" />
          </>
        ) : drink ? (
          <>
            <path fill="#fff" d="M-21-54h42L16 0h-32Z" />
            <path d="M-18-38q8 3 17 0t19 0L15-1h-30Z" fill="#edaa83" />
            <path d="M4-26l9-46 14-7M-13-31l8-3 3 8-8 3Zm17 11 7-3 3 7-7 3Z" />
          </>
        ) : box ? (
          <>
            <path fill="#fff" d="M-24 0v-51l14-9h34v52l-13 8Z" />
            <path fill="#f9bb9b" d="M-24 0v-51h35V0Z" />
            <path d="M11-51l13-9m-40 27H2m-17 6h12" />
          </>
        ) : (
          <>
            <rect x="-9" y="-65" width="18" height="11" rx="2" fill="#45423f" />
            <rect x="-17" y="-54" width="34" height="54" rx="7" fill="#fff" />
            <rect x="-17" y="-39" width="34" height="26" fill="#f6bd9b" />
            <path d="M-9-29H9m-15 6H6" />
          </>
        )}
      </g>
      {hands && (
        <path fill="#fff" d="M210 25l-42 19-24 1-18 10q-2 5 6 4l13-4-16 10q-2 5 5 4l19-8-14 10q0 5 6 3l24-10 41-12Z" />
      )}
      {zoom ? (
        <path stroke="#cb4726" d="M53 33V17h17m70 0h17v16M53 70v16h17m70 0h17V70" />
      ) : (
        <path stroke="#cb4726" d="M160 96q21-1 28-9m-8 0h8l-1 7" />
      )}
    </svg>
  );
}
