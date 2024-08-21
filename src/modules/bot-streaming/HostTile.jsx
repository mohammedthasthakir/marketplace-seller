import {
  useHMSStore,
  selectCameraStreamByPeerID,
  useVideo,
} from "@100mslive/react-sdk";
import styles from "./HostTile.module.scss";
import { memo } from "react";
import GuestTile from "./GuestTile";

const HostTile = ({ peerID, guests = [], portrait }) => {
  const videoTrack = useHMSStore(selectCameraStreamByPeerID(peerID));
  const { videoRef } = useVideo({
    trackId: videoTrack?.id,
  });

  return (
    <div className={styles.container}>
      {videoTrack?.degraded ? (
        <span>Reconnecting ....</span>
      ) : (
        <div className={styles.videoWrap}>
          <video
            className={styles.video}
            ref={videoRef}
            autoPlay
            playsInline
            muted
          ></video>
          <div className={styles.guests}>
            {guests &&
              guests.length > 0 &&
              guests.map(
                (guest, i) =>
                  i < 3 && (
                    <div key={i}>
                      <GuestTile peerID={guest} />
                    </div>
                  )
              )}
          </div>
        </div>
      )}
    </div>
  );
};

export default memo(HostTile);
