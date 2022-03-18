import { useHMSActions, useHMSStore, selectScreenShareByPeerID } from '@100mslive/react-sdk';
import React, { useEffect, useRef } from 'react'
import { fullscreenToggle } from '../../shared/utils/common';
import styles from "./style.module.scss";

export default function ScreenShare({ peer }) {
  console.log(peer)
  const videoRef = useRef(null);
  const hmsActions = useHMSActions();
  // const latestScreenSharePeer = useHMSStore(selectPeerScreenSharing);

  const screenTrack = useHMSStore(selectScreenShareByPeerID(peer.id));

  useEffect(() => {
    (async () => {
      try {
        if (videoRef.current && screenTrack) {
          if (screenTrack.enabled) {
            await hmsActions.attachVideo(screenTrack.id, videoRef.current);
          } else {
            await hmsActions.detachVideo(screenTrack.id, videoRef.current);
          }
        }
      } catch (error) {
        console.log(error);
      }
    })();
  }, [screenTrack?.id, screenTrack?.enabled, screenTrack?.deviceID]);

  const fullScreen = (event) => {
    fullscreenToggle(videoRef.current)
  }

  return (
    <div id={styles['share-screen']} className={`fx-column fx-start-center fx-5`}>
      <div className={`${styles['share-screen-container']}`}>
        <div className={`${styles['share-screen-frame']}`}>
          <video
            controls={false}
            ref={videoRef}
            autoPlay={true}
            playsInline
            muted={true}></video>
        </div>
      </div>
      <div>
        {`${peer.isLocal ? 'You' : peer.name} (Sharing)`}
        <button onClick={fullScreen}>Full Screen</button>
      </div>
    </div>
  );
}
