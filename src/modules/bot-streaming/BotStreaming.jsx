import React, { useContext, useEffect, useState } from "react";
import {
  useHMSActions,
  useHMSStore,
  selectPeers,
  selectLocalPeer,
} from "@100mslive/react-sdk";
import TileBot from "../../components/100ms/TileBot";
import styles from "./BotStreaming.module.scss";
import { queryStringToJson } from "../../shared/utils/common";
import useHttp from "../../shared/hooks/http";
import GlobalContext from "../../shared/contexts/global";
import jwt from "jsonwebtoken";
import GuestTile from "./GuestTile";
import HostTile from "./HostTile";
import React, { useContext, useEffect, useState } from "react";
import {
  useHMSActions,
  useHMSStore,
  selectPeers,
  selectLocalPeer,
} from "@100mslive/react-sdk";
import TileBot from "../../components/100ms/TileBot";
import styles from "./BotStreaming.module.scss";
import { queryStringToJson } from "../../shared/utils/common";
import useHttp from "../../shared/hooks/http";
import GlobalContext from "../../shared/contexts/global";
import jwt from "jsonwebtoken";
import GuestTile from "./GuestTile";
import HostTile from "./HostTile";

const queryParams = queryStringToJson(window.location.search);

export default function BotStreaming() {
  const [TOKEN, setTOKEN] = useState(null);
  const hmsActions = useHMSActions();
  const { config } = useContext(GlobalContext);
  const peers = useHMSStore(selectPeers);
  const currentUser = { id: 1 };
  const localPeer = useHMSStore(selectLocalPeer);
  const { request: apiRequest } = useHttp();
  const [host, setHost] = useState(null);
  const [guests, setGuests] = useState([]);
  const [portrait, setPortrait] = useState(false);
  const app_secret = config.APP_SECRET;
  //    let a=1
  useEffect(() => {
    onGeneratingTokenEndpoint();
  }, []);

  useEffect(() => {
    if (
      ![null, undefined, ""].includes(TOKEN) &&
      [null, undefined].includes(localPeer)
    )
      joinRoom();
  }, [TOKEN]);

  const onGeneratingTokenEndpoint = async () => {
    // const onCreatingTokenEndpoint = () => {
    const payload = {
      access_key: config.APP_ACCESS_KEY, // App Access Key
      room_id: queryParams?.roomID, // My room
      user_id: "1", // User ID assigned by you (different from 100ms' assigned id)
      role: config.ROLE, //trainer-role-8075 trainer-role-3996
      type: "app",
      version: 2,
    };

    jwt.sign(
      payload,
      app_secret,
      {
        algorithm: "HS256",
        expiresIn: "24h",
        jwtid: "asdadasdas345345sdfas87sd8f76as",
      },
      (err, token) => {
        // console.log(token);
        setTOKEN(token);
      }
    );
  };

  const joinRoom = async () => {
    try {
      const joinConfig = {
        userName: queryParams?.name || "beam",
        authToken: TOKEN,
        metaData: JSON.stringify({
          userID: currentUser?.userID,
        }),
        settings: {
          isAudioMuted: true,
          isVideoMuted: true,
        },
        rememberDeviceSelection: true,
      };

      await hmsActions.join(joinConfig);
    } catch (error) {
      console.log(error);
    }
  };

  // useEffect(() => {
  //   // if (guests.length > 0) console.log(guests, "guests", host);
  // }, [guests]);

  useEffect(() => {
    // console.log(peers);
    onHandleUpdatePeers();
  }, [peers]);

  const onHandleUpdatePeers = () => {
    let datas = [];
    let isTrainerAvailable = false;
    peers.forEach((peer) => {
      if (
        peer.id !== localPeer?.id &&
        !config.HMS_ROLE_CONDITION.skipRole.includes(peer?.roleName)
      ) {
        if (["host", "host-landscape"].includes(peer?.roleName)) {
          setHost(peer?.id);
          setPortrait(peer?.roleName === "host" ? true : false);
          isTrainerAvailable = true;
        } else if (
          config.HMS_ROLE_CONDITION.smallScreenRole.includes(peer?.roleName)
        ) {
          datas.push(peer?.id);
        }
        if (!isTrainerAvailable) setHost(null);
      }
    });
    setGuests([...datas]);
  };

  return (
    <>
      {localPeer ? (
        <div className={styles.container}>
          {host && portrait && (
            <HostTile peerID={host} guests={guests} portrait={portrait} />
          )}

          {host && !portrait && (
            <>
            (<div id={styles.tilebot_stream} style={{ backgroundColor: 'white', height: '100vh' }}>
                    {
                        host &&
                        <TileBot peerID={host} type={'MAX_SCREEN'} />
                    }
                    <div className={`${styles.sub_cards} fx-row fx-no-grow fx-no-shrink fx-start-start`}>
                        {
                            guests && guests.length > 0 &&
                            guests.map((guest, i) => (
                                i < 3 &&
                                <div key={`${guest}${i}`}><TileBot peerID={guest} type={'MIN_SCREEN'} /></div>
                            ))
                        }
                    </div>
                </div>)
            </>
          )}
        </div>
      ) : (
        <div style={{ color: "white" }}>loading</div>
      )}
    </>
  );
}
