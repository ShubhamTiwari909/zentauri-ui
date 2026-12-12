import { ReleaseBeaconBase } from "./release-beacon-base";
import type { ReleaseBeaconProps } from "./types";

export function ReleaseBeacon(props: ReleaseBeaconProps) {
  return <ReleaseBeaconBase {...props} />;
}
