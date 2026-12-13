import { Composition, registerRoot } from "remotion";
import { BridgeShort } from "./videos/bridge/Bridge";
import { DandiShort } from "./videos/dandi/Bridge";

const Root = () => {
  return (
    <>
      <Composition
        id="BridgeShort"
        component={BridgeShort}
        durationInFrames={2010}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{}}
      />
      <Composition
        id="DandiShort"
        component={DandiShort}
        durationInFrames={1950}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{}}
      />
    </>
  );
};

registerRoot(Root);