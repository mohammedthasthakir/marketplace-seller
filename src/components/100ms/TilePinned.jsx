import React, { useEffect, useRef } from "react";
import {
    useHMSActions,
    useHMSStore,
    selectCameraStreamByPeerID,
    selectPeerByID,
    useVideo
} from "@100mslive/react-sdk";
import { useInView } from 'react-intersection-observer';
import styles from "./style.module.scss";

const Tile = ({ peerID, mirror, className, followRatio = true }) => {
    // if ([null, undefined].includes(followRatio)) followRatio = true;
    const hmsActions = useHMSActions();
    const peer = useHMSStore(selectPeerByID(peerID))
    // const { ref: inViewRef, inView } = useInView({ threshold: 0.5 });
    // const videoRef = useRef(null);
    const { videoRef } = useVideo({
        trackId: peer?.videoTrack
    });
    // const videoTrack = useHMSStore(selectCameraStreamByPeerID(peerID));
    // useEffect(() => {
    //     (async () => {
    //         try {
    //             if (videoRef.current && videoTrack) {
    //                 if (videoTrack.enabled) {
    //                     await hmsActions.attachVideo(videoTrack.id, videoRef.current);
    //                 } else {
    //                     await hmsActions.detachVideo(videoTrack.id, videoRef.current);
    //                 }
    //             }
    //         } catch (error) {
    //             console.log(error);
    //         }
    //     })();
    // }, [videoTrack?.id, videoTrack?.enabled, hmsActions]);

    return (
        <div id={styles.tile} className={`fx-column fx-center-center fx-5 fx-grow fx-shrink ${className ? className : ''} ${followRatio ? styles['aspect-ratio'] : ''}`}>
            <div className={`${styles['tile-container']}`}>
                <div className={`${styles['tile-frame']}`}>
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className={`${mirror ? styles.mirror : ""}`}
                    >
                    </video>
                    <div className={`${styles.thumbnail_reconnecting} fx-column fx-center-center `}>
                        {
                            peer?.videoTrack?.degraded &&
                            <span>Reconnecting ....</span>
                        }
                    </div>


                </div>
            </div>
            {/* <div className={`fx-row fx-start-center fx-10`}>
        <div className={`${styles.username}`}>{`${peer.name}`}</div>
        {
          peer.userData &&
          (
            <div>{`${peer.userData?.level}`}</div>
          )
        }
      </div> */}
        </div>
    );
};

export default React.memo(Tile);
