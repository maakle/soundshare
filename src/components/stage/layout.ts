export type RailLayout = {
  /** Left edge of each card, in the order given. */
  lefts: number[];
  /** Total width; larger than the viewport when the rail has to scroll. */
  width: number;
};

type Cluster = { count: number; offsetSum: number; left: number };

/**
 * Place equally wide cards along a rail as close as possible to where they
 * belong, without overlapping. `positions` are 0-1 and sorted.
 *
 * Cards that would collide merge into a cluster centred on their average
 * target, and clusters keep merging until nothing overlaps.
 */
export function layoutRail(
  positions: number[],
  cardWidth: number,
  gap: number,
  viewport: number,
): RailLayout {
  const step = cardWidth + gap;
  const width = Math.max(viewport, positions.length * step - gap);
  const clusters: Cluster[] = [];

  const place = (cluster: Cluster) => {
    const span = cluster.count * step - gap;
    const ideal = cluster.offsetSum / cluster.count;
    cluster.left = Math.min(Math.max(0, ideal), width - span);
  };

  for (const position of positions) {
    let cluster: Cluster = {
      count: 1,
      offsetSum: position * width - cardWidth / 2,
      left: 0,
    };
    place(cluster);

    let previous = clusters.at(-1);
    while (previous && previous.left + previous.count * step > cluster.left) {
      clusters.pop();
      cluster = {
        count: previous.count + cluster.count,
        // Each member's target minus its place in the cluster.
        offsetSum:
          previous.offsetSum + cluster.offsetSum - cluster.count * previous.count * step,
        left: 0,
      };
      place(cluster);
      previous = clusters.at(-1);
    }
    clusters.push(cluster);
  }

  return {
    width,
    lefts: clusters.flatMap(({ left, count }) =>
      Array.from({ length: count }, (_, index) => left + index * step),
    ),
  };
}

const PIN = 32;
/** Negative, so neighbours overlap a little but each can still be clicked. */
const PIN_GAP = -10;

/** Centres of the avatars under the waveform, nudged apart where they'd stack. */
export function layoutPins(positions: number[], viewport: number) {
  const { lefts, width } = layoutRail(positions, PIN, PIN_GAP, viewport);
  return width > viewport
    ? positions.map((position) => position * viewport)
    : lefts.map((left) => left + PIN / 2);
}
