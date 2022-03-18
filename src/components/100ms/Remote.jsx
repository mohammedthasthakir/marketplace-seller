import { selectIsPeerAudioEnabled, selectIsPeerVideoEnabled, selectPeerAudioByID, useHMSActions, useHMSStore } from "@100mslive/react-sdk";
import React, { useState } from "react";
import styles from "./style.module.scss";
import Tile from "./Tile";

const Remote = ({ peer, onPin, isPinned }) => {
  const [userData] = useState(() => peer.metadata ? JSON.parse(peer.metadata) : null)
  const hmsActions = useHMSActions();
  const isPeerAudioEnabled = useHMSStore(selectIsPeerAudioEnabled(peer.id));
  const isPeerVideoEnabled = useHMSStore(selectIsPeerVideoEnabled(peer.id));
  const audioLevel = useHMSStore(selectPeerAudioByID(peer.id));

  const toggleAudio = async () => {
    console.log(peer);
    try {
      await hmsActions.setEnabledTrack(peer.audioTrack, !isPeerAudioEnabled);
    } catch (error) {
      // Permission denied or invalid track ID or not connected to room
      console.error(error);
    }
  }
  const toggleVideo = async () => {
    try {
      await hmsActions.setEnabledTrack(peer.videoTrack, !isPeerAudioEnabled);
    } catch (error) {
      // Permission denied or invalid track ID or not connected to room
      console.error(error);
    }
  }

  const pinHandller = () => {
    if (!isPinned) onPin(peer.id)
    else onPin(null)
  }

  return (
    <div id={styles.remotepeer} className={`fx-column fx-start-center fx-5 ${isPinned ? 'pinned' : ''}`}>
      <Tile className={`${styles['video-tile']}`} peer={{ ...peer, userData }} />
      <div className={`fx-row fx-center-center fx-5`}>
        <span>{isPeerAudioEnabled ? audioLevel > 0 ? "Speaking" : "Silent" : "On Mute"}</span>
        <span>{isPeerVideoEnabled ? "Presenting" : "On Hide"}</span>
        <button onClick={pinHandller}>{isPinned ? "Pinned" : "Pin"}</button>
        <button onClick={toggleAudio}>{isPeerAudioEnabled ? "Mute" : "Unmute"}</button>
        <button onClick={toggleVideo}>{isPeerVideoEnabled ? "Hide" : "Unhide"}</button>
      </div>
    </div>
  );
};

export default Remote;
