import { Composition } from "remotion";
import { HookForgePromo, PROMO_DURATION_IN_FRAMES, PROMO_FPS } from "./HookForgePromo";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="HookForgePromo"
      component={HookForgePromo}
      durationInFrames={PROMO_DURATION_IN_FRAMES}
      fps={PROMO_FPS}
      width={1080}
      height={1920}
    />
  );
};
