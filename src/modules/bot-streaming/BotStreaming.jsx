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
      access_key: "66b63208907fabf37502b42e", // App Access Key
      room_id: queryParams?.roomID || "621f67a67a9d04e28c60dcb2", // My room
      user_id: "1", // User ID assigned by you (different from 100ms' assigned id)
      role: config.ROLE, //trainer-role-8075 trainer-role-3996
      type: "app",
      version: 2,
    };

    jwt.sign(
      payload,
      "d3jbdKSAC2ITuootrucl2zljZkE0nUwzlBFETMT_Jbvs9aHdIVvSGTBoRvA9VGPXI5gW2x7oZjYzlCUbddmEGwFSv-1IruTdUWb6WbGhp99C63CnVmewQ5lGxaIhQbU2Wmv87vCyEXOzf6R_arQAuU2ukNbfHecwhiUeaNztiGg=",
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
        authToken:
          "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ2ZXJzaW9uIjoyLCJ0eXBlIjoiYXBwIiwiYXBwX2RhdGEiOm51bGwsImFjY2Vzc19rZXkiOiI2MGVjMjA3YzU3NGZlNjkyMGIyNTYwMjIiLCJyb2xlIjoiaG9zdCIsInJvb21faWQiOiI2NmJhMGFmMmE2NWIzNDFjMzQ1YmRhNmUiLCJ1c2VyX2lkIjoiZDExOTNkMDEtNTM2OS00ZDU2LTlhYWMtNGUzMTE1MDcwNDU3IiwiZXhwIjoxNzIzNjE2NDE0LCJqdGkiOiIwMWEyOGI0Yy05OWYzLTQwODAtYTZhNi0xNzA5NmY5YzQyZjQiLCJpYXQiOjE3MjM1MzAwMTQsImlzcyI6IjYwZWMyMDdjNTc0ZmU2OTIwYjI1NjAxZiIsIm5iZiI6MTcyMzUzMDAxNCwic3ViIjoiYXBpIn0.XM6mKMHgdQ0VEjpstML0p8mdSBFOHO2YfWBsGHLaZ8E",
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

  useEffect(() => {
    // if (guests.length > 0) console.log(guests, "guests", host);
  }, [guests]);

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

  console.log(host,'...');

  return (
    <>
      {localPeer ? (
        <div className={styles.container}>
          {host && (
            <HostTile peerID={host} guests={guests} portrait={portrait} />
          )}

          {/* {host && !portrait && (
            <>
              <div style={{ width: 200, height: 200, backgroundColor: "red" }}>
                <GuestTile peerID={guests[0]} />
              </div>
            </>
          )} */}
        </div>
      ) : (
        <div style={{ color: "white" }}>loading</div>
      )}
    </>
  );
}
