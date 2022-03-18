import React, { useState, useEffect } from "react";
import Circle from '../UI/circle/Circle';
import {
  useHMSActions,
  useHMSStore,
  selectIsLocalAudioEnabled,
  selectIsLocalVideoDisplayEnabled,
  selectAudioPlaylist
} from "@100mslive/react-sdk";
import { v4 as uuid } from 'uuid';
import styles from "./style.module.scss";
import Tile from "./Tile";
import { timeFormat } from "../../shared/utils/common";

const Local = ({ peer, onPin, isPinned }) => {
  const hmsActions = useHMSActions();
  const [userData] = useState(() => peer.metadata ? JSON.parse(peer.metadata) : null)
  const isLocalAudioEnabled = useHMSStore(selectIsLocalAudioEnabled);
  const isLocalVideoEnabled = useHMSStore(selectIsLocalVideoDisplayEnabled);
  const audioList = useHMSStore(selectAudioPlaylist.list);
  // const videoList = useHMSStore(selectVideoPlaylist.list);
  const selectedMusicItem = useHMSStore(selectAudioPlaylist.selectedItem);
  // const selectedVideoItem = useHMSStore(selectVideoPlaylist.selectedItem);
  const audioVolume = useHMSStore(selectAudioPlaylist.volume);
  const [mute, setMute] = useState()
  // const videoVolume = useHMSStore(selectVideoPlaylist.volume);
  const selectionMusicItem = useHMSStore(selectAudioPlaylist.selection);
  // const selectionVideoItem = useHMSStore(selectVideoPlaylist.selection);
  // const audioProgress = useHMSStore(selectAudioPlaylist.progress);
  const currentTime = useHMSStore(selectAudioPlaylist.currentTime);
  // const videoProgress = useHMSStore(selectVideoPlaylist.progress);
  // const videoTrack = useHMSStore(selectVideoPlaylistVideoTrackByPeerID(peer.id));
  // const videoPlaylistAudioTrack = useHMSStore(selectVideoPlaylistAudioTrackByPeerID(peer.id));
  // const audioPlaylistAudioTrack = useHMSStore(selectAudioPlaylistTrackByPeerID(peer.id));
  // const audioRef = useRef(null)
  const [showMusicPlayer, setShowMusicPlayer] = useState(false)


  const toggleAudio = async () => {
    await hmsActions.setLocalAudioEnabled(!isLocalAudioEnabled);
  }


  const toggleVideo = async () => {
    await hmsActions.setLocalVideoEnabled(!isLocalVideoEnabled);
  }


  const pinHandller = () => {
    if (!isPinned) onPin(peer.id)
    else onPin(null)
  }


  useEffect(() => {
    onSetPlaylistHandler();
    // let audio = new Audio(audioRef.current.src)
    // const audioChannel = new AudioContext();
    // let mediaStream = audioChannel.createMediaStreamDestination();
    // let source = audioChannel.createMediaElementSource(audio);
    // source.connect(mediaStream)
    // let musicStream = mediaStream.stream;
    // setTrack(musicStream.getAudioTracks())
  }, [])


  const playMusic = async (music) => {
    await hmsActions.audioPlaylist.play(music.id)
  }


  const muteHandler = async () => {
    if (!mute) {
      await hmsActions.audioPlaylist.setVolume(0)
    }
    else {
      await hmsActions.audioPlaylist.setVolume(100)
    }
    setMute(!mute)
  }


  const onSetPlaylistHandler = async () => {
    // await hmsActions.audioPlaylist.setList([]);
    let audioListItems = [
      {
        name: 'Lonely',
        // metadata: '',
        id: '170',
        url: 'https://bc-public-static-assets.s3.ap-south-1.amazonaws.com/webapp/playlist/audio2.mp3',
        type: 'audio',
        duration: 100
      },
      {
        name: 'Shapeo',
        // metadata: '',
        id: '171',
        url: 'https://bc-public-static-assets.s3.ap-south-1.amazonaws.com/webapp/playlist/audio1.mp3',
        type: 'audio',
        duration: 120
      },
      {
        name: 'Despac',
        // metadata: '',
        id: '172',
        url: 'https://bc-public-static-assets.s3.ap-south-1.amazonaws.com/webapp/playlist/audio1.mp3',
        type: 'audio',
        duration: 80
      }
    ]
    await hmsActions.audioPlaylist.setList(audioListItems);
    setShowMusicPlayer(true)
  }


  const handleMusicEvents = async (action, params = null) => {
    console.log(selectedMusicItem, selectionMusicItem);
    try {
      switch (action) {
        case 'PREVIOUS': {
          if (selectionMusicItem && selectionMusicItem.hasPrevious)
            await hmsActions.audioPlaylist.playPrevious()
          else {
            await hmsActions.audioPlaylist.play(selectedMusicItem.id)
          }
          break;
        }
        case 'NEXT': {
          if (selectionMusicItem && selectionMusicItem.hasNext)
            await hmsActions.audioPlaylist.playNext()
          else {
            await hmsActions.audioPlaylist.play(selectedMusicItem.id)
          }
          break;
        }
        case 'PLAY': {
          await hmsActions.audioPlaylist.play(selectedMusicItem.id)
          break;
        }
        case 'PAUSE': {
          await hmsActions.audioPlaylist.pause(selectedMusicItem.id)
          break;
        }
        case 'STOP': {
          await hmsActions.audioPlaylist.stop()
          break;
        }
        case 'VOLUME': {
          await hmsActions.audioPlaylist.setVolume(params)
          break;
        }
        case 'GETCURRENTTIME': {
          let currentTime = await hmsActions.audioPlaylist.getCurrentTime()
          console.log(currentTime)
          break;
        }
        case 'FORWARD': {
          await hmsActions.audioPlaylist.seek(params)
          break;
        }
        case 'BACKWARD': {
          await hmsActions.audioPlaylist.seek(-params)
          break;
        }
        case 'MOVE_TRACK_DURATION': {
          await hmsActions.audioPlaylist.seekTo(params)
          break;
        }
        default: {
          break
        }
      }
    } catch (error) {
      console.error(error)
    }
  }


  return (
    <div id={styles.localpeer} className={`fx-column fx-start-center fx-5 ${isPinned ? 'pinned' : ''}`}>
      <Tile className={`${styles['video-tile']}`} peer={{ ...peer, name: peer.name + " (You)", userData }} mirror />
      <div className={`fx-row fx-center-center`}>
        <button onClick={toggleAudio}>{isLocalAudioEnabled ? "Mute" : "Unmute"}</button>
        <button onClick={toggleVideo}>{isLocalVideoEnabled ? "Hide" : "Unhide"}</button>
        <button onClick={pinHandller}>{isPinned ? "Pinned" : "Pin"}</button>
        {/* <button onClick={musicHandler}>{isPlaying ? "Stop Music" : "Play Music"}</button>
        <audio style={{ display: 'none' }} ref={audioRef} src="https://bc-public-static-assets.s3.ap-south-1.amazonaws.com/webapp/playlist/audio1.mp3" />
        <button onClick={onSetPlaylistHandler}>Playlist Add</button> */}
      </div>
      <br />
      {
        showMusicPlayer && selectedMusicItem &&
        <>
          <Circle>{selectedMusicItem.name[0]}</Circle>
          <div className={`fx-row fx-start-center fx-5`}>
            <span>{timeFormat(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={selectedMusicItem.duration}
              step={1}
              value={currentTime}
              onChange={(e) => handleMusicEvents('MOVE_TRACK_DURATION', e.target.valueAsNumber)}
            />
            <span>{timeFormat(selectedMusicItem.duration)}</span>
          </div>
          <div className={`fx-row fx-start-center fx-5`}>
            <span onClick={() => handleMusicEvents('PREVIOUS')}>&#x23ee;</span>
            {/* <span onClick={() => handleMusicEvents('FORWARD', 10)}>&#x23f6;</span> */}
            <span onClick={() => handleMusicEvents(selectedMusicItem.playing ? 'PAUSE' : 'PLAY')}>{selectedMusicItem.playing ? <>&#x23f8;</> : <>&#9658;</>}</span>
            {/* <span onClick={() => handleMusicEvents('BACKWARD', 10)}>&#x23f7;</span> */}
            <span onClick={() => handleMusicEvents('NEXT')}>&#x23ed;</span>
            <br />
          </div>

          <div className={`fx-row fx-start-center fx-5`}>
            <span onClick={muteHandler}>{mute ? <>&#128264;</> : <>&#128266;</>}</span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={audioVolume}
              onChange={(e) => handleMusicEvents('VOLUME', e.target.valueAsNumber)}
            />

          </div>
        </>
      }
      {
        audioList &&
        <div className={`fx-column fx-start-stretch fx-5`}>
          {
            audioList.map((music) => (
              <div key={uuid()} onClick={() => playMusic(music)} className={`fx-row fx-start-center fx-5`}>
                <Circle size={25}>{music.name[0]}</Circle>
                <span>{music.name}</span>
              </div>
            ))
          }
        </div>
      }
      <span onClick={() => handleMusicEvents('STOP')}>&#x23f9;Stop PlayList</span>
    </div>
  );
};

export default Local;
