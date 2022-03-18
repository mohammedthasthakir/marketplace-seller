import { useHMSActions, useHMSStore, selectTrackByID } from '@100mslive/react-sdk';
import React, { useEffect, useRef } from 'react'

export default function BigScreen({ peer, trackID }) {
  const videoRef = useRef(null);
  const hmsActions = useHMSActions();
  // const latestScreenSharePeer = useHMSStore(selectPeerScreenSharing);

  const screenTrack = useHMSStore(selectTrackByID(trackID));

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

  return (
    <div>
      <video
        ref={videoRef}
        autoPlay={true}
        playsInline
        muted={true}></video>
      <div>{`${peer.isLocal ? 'You' : peer.name} (Sharing)`}</div>
    </div>
  );
}
