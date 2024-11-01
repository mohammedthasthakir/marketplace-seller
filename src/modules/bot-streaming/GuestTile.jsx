import {
  useHMSStore,
  selectCameraStreamByPeerID,
  useVideo,
} from "@100mslive/react-sdk";
import styles from "./GuestTile.module.scss";
import { memo } from "react";

const GuestTile = ({ peerID }) => {
  const videoTrack = useHMSStore(selectCameraStreamByPeerID(peerID));
  const { videoRef } = useVideo({
    trackId: videoTrack?.id,
  });

  return (
    <div className={styles.container}>
      {videoTrack?.degraded ? (
        <span>Reconnecting ....</span>
      ) : (
        <video ref={videoRef} autoPlay playsInline muted />
      )}
    </div>
  );
};

export default memo(GuestTile);
