import { useElementSize } from './use-element-size';
import { Silk, type SilkColor } from './silk';

type SilkStripProps = { seed: number; height: number; color: SilkColor; strength?: number };

export function SilkStrip({ height, ...silk }: SilkStripProps) {
  const [box, { width }] = useElementSize<HTMLDivElement>();
  return (
    <div ref={box} style={{ height }} aria-hidden="true">
      <svg width={width} height={height} overflow="visible" display="block">
        {width > 0 && <Silk {...silk} width={width} height={height} y={height / 2} />}
      </svg>
    </div>
  );
}
