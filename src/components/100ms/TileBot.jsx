import React, { useEffect, useRef } from "react";
import {
    useHMSActions,
    useHMSStore,
    selectCameraStreamByPeerID,
    useVideo
} from "@100mslive/react-sdk";
import styles from "./style.module.scss";


const TileBot = ({ peerID, mirror, className, followRatio = true, type = 'NORMAL' }) => {
    // if ([null, undefined].includes(followRatio)) followRatio = true;
    console.log('perid', peerID)
    const hmsActions = useHMSActions();
    // const videoRef = useRef(null);
    const videoTrack = useHMSStore(selectCameraStreamByPeerID(peerID));
    const { videoRef } = useVideo({
        trackId: videoTrack?.id
    });
    // useEffect(() => {
    //   (async () => {
    //     try {
    //       if (videoRef.current && videoTrack) {
    //         if (inView) {
    //           if (videoTrack.enabled) {
    //             await hmsActions.attachVideo(videoTrack.id, videoRef.current);
    //           } else {
    //             await hmsActions.detachVideo(videoTrack.id, videoRef.current);
    //           }
    //         }
    //         else {
    //           await hmsActions.detachVideo(videoTrack.id, videoRef.current);
    //         }
    //       }
    //     } catch (error) {
    //       console.log(error);
    //     }
    //   })();
    // }, [videoTrack?.id, videoTrack?.enabled, hmsActions, inView]);

    return (
        <div id={styles.tilebot} className={`fx-column fx-start-stretch fx-5 fx-grow fx-shrink ${type === 'MIN_SCREEN' ? styles.sub : styles.card_video}  `}>
            <div className={`${styles['tile_container']}`}>
                <div className={`${styles['tile_frame']} fx-column fx-start-stretch`}>
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className={`${mirror ? styles.mirror : ""} ${styles.tilebot_video} `}
                    >
                    </video>
                    <div className={`${styles.thumbnail_reconnecting} fx-column fx-center-center `}>
                        {
                            videoTrack?.degraded &&
                            <span>Reconnecting ....</span>
                        }
                    </div>
                </div>
            </div>
        </div>
        /* <div className={`fx-row fx-start-center fx-10`}>
    <div className={`${styles.username}`}>{`${peer.name}`}</div>
    {
      peer.userData &&
      (
        <div>{`${peer.userData?.level}`}</div>
      )
    }
  </div> */

    );
};

export default React.memo(TileBot);
