import React, { useEffect, useState } from "react";
import {
  useHMSStore,
  selectPeers,
  selectLocalPeer,
  useHMSActions,
  selectIsSomeoneScreenSharing,
  selectIsLocalScreenShared,
  selectPeersScreenSharing,
  selectUnreadHMSMessagesCount
} from "@100mslive/react-sdk";
import Local from "./Local";
import Remote from "./Remote";
import HMSErrorBoundary from "./HMSErrorBoundary";
import Notice from "./Notice";
import ScreenShare from "./ScreenShare";
import Conversation from "./Conversation";
import Timer from "../UI/timer/Timer";

const waitingTime = 1000 * 60 * 2;
const Room = () => {
  const peers = useHMSStore(selectPeers);
  const localPeer = useHMSStore(selectLocalPeer);
  const hmsActions = useHMSActions();
  const isSomeoneScreenSharing = useHMSStore(selectIsSomeoneScreenSharing);
  const isLocalScreenSharing = useHMSStore(selectIsLocalScreenShared);
  const screenSharePeers = useHMSStore(selectPeersScreenSharing);
  const unreadMsgCount = useHMSStore(selectUnreadHMSMessagesCount)

  const [showConversation, setShowConversation] = useState(false)
  const [isTrainerAvailable, setTrainerAvailable] = useState(false)
  // const [bigScreen, setBigScreen] = useState(null)
  const [pinnedScreen, setPinnedScreen] = useState(null)
  const [pinnedID, setPinnedID] = useState(null)


  const leaveRoom = () => {
    hmsActions.leave();
  }

  const shareScreen = async () => {
    try {
      await hmsActions.setScreenShareEnabled(!isLocalScreenSharing);
    } catch (error) {
      console.log(error);
    }
  }

  const toggleConversation = () => {
    setShowConversation(!showConversation)
  }

  useEffect(() => {
    const trainerIndex = peers.findIndex(item => item.role === 'trainer-role-8075')
    setTrainerAvailable(trainerIndex >= 0)
    console.log(peers);
  }, [peers])

  useEffect(() => {
    const screenData = peers.find(item => item.id === pinnedID)
    setPinnedScreen(screenData)
  }, [pinnedID])

  const onTimeEnd = () => {
    console.log('end');
  }

  return (
    <HMSErrorBoundary>
      <div className={`fx-column fx-start-stretch fx-25`}>
        <Notice />

        <div className={`fx-row fx-center-center`}>
          <button onClick={leaveRoom}>Leave</button>
          <button type="button" className={`${unreadMsgCount ? 'new_message' : ''}`} onClick={toggleConversation}>{showConversation ? 'Hide Chat' : 'Show Chat'}</button>
          <button onClick={shareScreen}>{(isLocalScreenSharing) ? 'Stop Sharing' : 'Share Screen'}</button>
        </div>

        {
          (showConversation) &&
          <Conversation />
        }

        {
          !isTrainerAvailable &&
          (
            <div>
              Pl wait, trainer will join within <Timer time={waitingTime} onEnd={onTimeEnd} />
            </div>
          )
        }

        {/* {
          (bigScreen) &&
          <BigScreen peer={bigScreen} track={bigScreen} />
        } */}

        {
          (isSomeoneScreenSharing && screenSharePeers.length > 0) &&
          (screenSharePeers.map((item) => {
            return <ScreenShare key={item.id} peer={item} />
          }))
        }

        <div className={`fx-row-wrap fx-center-start fx-5`}>
          {localPeer && <Local peer={localPeer} onPin={setPinnedID} isPinned={pinnedID === localPeer.id} />}
          {peers && peers.map((peer) =>
            !peer.isLocal &&
            <Remote key={peer.id} peer={peer} onPin={setPinnedID} isPinned={pinnedID === peer.id} />
          )}
        </div>
      </div>
    </HMSErrorBoundary>
  );
};

export default Room;
