import React, { useContext, useEffect, useState } from 'react';
import { useHMSActions, useHMSStore, selectPeers, selectHLSState, selectLocalPeer } from '@100mslive/react-sdk';
import TileBot from '../../components/100ms/TileBot';
import MatDialog from '../../components/UI/mat-dialog/MatDialog';
import DeviceSetting from '../../components/device-setting/DeviceSetting';
import styles from './LiveStreaming.module.scss'
import { queryStringToJson } from '../../shared/utils/common';
import useHttp from '../../shared/hooks/http';
import GlobalContext from '../../shared/contexts/global';
import jwt from 'jsonwebtoken';
import { Swiper, SwiperSlide } from "swiper/react/swiper-react"
import SwiperCore, {
    Pagination, Thumbs
} from 'swiper';

import 'swiper/swiper-bundle.min.css'
import 'swiper/swiper.min.css'
import { APP_ACCESS_KEY, APP_SECRET, HMS_ROLE_CONDITION, ROLE } from '../../config/env';

SwiperCore.use([Thumbs]);
const queryParams = queryStringToJson(window.location.search);

export default function LiveStreaming() {
    const [TOKEN, setTOKEN] = useState(null);
    const hmsActions = useHMSActions();
    const { config } = useContext(GlobalContext)
    const peers = useHMSStore(selectPeers);
    const currentUser = { id: 1 }
    const localPeer = useHMSStore(selectLocalPeer);
    const { request: apiRequest } = useHttp()
    const [host, setHost] = useState(null)
    const [guests, setGuests] = useState([])
    const app_secret = APP_SECRET
    const [streamStarted, setStreamStarted] = useState(false)
    const hlsState = useHMSStore(selectHLSState)
    const [dialog, setDialog] = useState(false)


    useEffect(() => {
        console.log(hlsState)
    }, [hlsState])

    useEffect(() => {
        onGeneratingTokenEndpoint()
        console.log(hlsState)
    }, [])

    useEffect(() => {
        if (![null, undefined, ''].includes(localPeer) && !streamStarted) {
            if (hlsState.running) {
                console.log(hlsState.variants[0]?.url)
                hlsStreamingHandler('STOP_STREAMING')
            }
            else {
                hlsStreamingHandler('START_STREAMING')
            }
        }

    }, [localPeer])

    const hlsStreamingHandler = async (action) => {
        if (action === 'START_STREAMING') {
            const params = {
                variants: [{ meetingURL: `https://bot.rcbfanapp.uat.betabasket.net/bot-streaming?roomID=${queryParams?.roomID}`, metadata: "landscape" }]
                // variants: [{ meetingURL: `http://localhost:3000/bot-streaming?roomID=${queryParams?.roomID}`, metadata: "landscape" }]
            };
            params.recording = { singleFilePerLayer: true, hlsVod: false }; // to enable recording
            try {
                await hmsActions.startHLSStreaming(params);
                console.log('stream started')
            } catch (err) {
                console.error("failed to start hls", err);
            }
        }
        else {
            try {
                await hmsActions.stopHLSStreaming();
            } catch (err) {
                console.error("failed to stop hls", err);
            }
        }
        setStreamStarted(!streamStarted)
    }

    useEffect(() => {
        if (![null, undefined, ''].includes(TOKEN) && [null, undefined].includes(localPeer))
            joinRoom()
    }, [TOKEN])

    const onGeneratingTokenEndpoint = async () => {
        // const onCreatingTokenEndpoint = () => {
        const payload = {
            access_key: APP_ACCESS_KEY, // App Access Key
            room_id: queryParams?.roomID || '621f67a67a9d04e28c60dcb2', // My room
            user_id: '1', // User ID assigned by you (different from 100ms' assigned id)
            role: ROLE, //trainer-role-8075 trainer-role-3996
            type: 'app',
            version: 2
        };
        jwt.sign(
            payload,
            app_secret,
            { algorithm: 'HS256', expiresIn: '24h', jwtid: 'asdadasdas345345sdfas87sd8f76as' },
            (err, token) => {
                console.log(token);
                setTOKEN(token);
            }
        );

    }

    const joinRoom = async () => {
        try {
            const joinConfig = {
                userName: queryParams?.name || 'beam',
                authToken: TOKEN,
                metaData: JSON.stringify({
                    userID: currentUser?.userID,
                    level: queryParams?.level || 8,
                    role: ROLE,
                    isHandRaised: false,
                    handRaisedTime: null,
                    pinnedPeers: [],

                    isInjured: false,
                    friendsList: queryParams.friendsList || '[]',
                    videoPrivacy: '',
                    isInjuredInSession: false
                }),
                settings: {
                    isAudioMuted: true,
                    isVideoMuted: true
                },
                rememberDeviceSelection: true
            };
            await hmsActions.join(joinConfig);
        } catch (error) {
            console.log(error);
        }
    }

    useEffect(() => {
        if (guests.length > 0)
            console.log(guests, 'guests', host)
    }, [guests])


    useEffect(() => {
        console.log(peers);
        onHandleUpdatePeers()
    }, [peers])

    const onHandleUpdatePeers = () => {
        let datas = []
        let isTrainerAvailable = false
        peers.forEach((peer) => {
            if (peer.id !== localPeer?.id && !HMS_ROLE_CONDITION.skipRole.includes(peer?.roleName)) {
                if (HMS_ROLE_CONDITION.bigScreenRole === peer?.roleName) {
                    setHost(peer?.id)
                    isTrainerAvailable = true
                }
                else if (HMS_ROLE_CONDITION.smallScreenRole.includes(peer?.roleName)) {
                    datas.push(peer?.id)
                }
                if (!isTrainerAvailable)
                    setHost(null)
            }
        })
        setGuests([...datas])
    }

    const onLeaveLiveHandler = async () => {
        try {
            const lock = false;
            await hmsActions.endRoom(lock, 'Session Over');

        }
        catch (error) {
            console.error(error);
        }
    }

    const unblockAudioHandler = async () => {
        await hmsActions.unblockAudio()
    }

    return (
        <>
            {localPeer
                ?
                (<div id={styles.tilebot_stream} className={`fx-row fx-start-center fx-grow fx-shrink`} >
                    {/* <div className={`fx-column fx-center-center`}> */}


                    <div className={`${styles.main_thumbnail}`} >
                        {
                            host &&
                            <TileBot peerID={host} type={'MAX_SCREEN'} />
                        }
                        <div className={`${styles.controls} fx-row-wrap fx-center-center`}>
                            <div className={`${styles.control_item} fx-row fx-center-center`} onClick={() => setDialog(!dialog)}>
                                <span style={{ color: '#fff' }}>Device Setting</span>
                            </div>
                            <div className={`${styles.control_item} fx-row fx-center-center`} onClick={unblockAudioHandler}>
                                <span style={{ color: '#fff' }}>UnblockAudio</span>
                            </div>
                            <div onClick={onLeaveLiveHandler} className={`${styles.control_item} ${styles.leave} fx-row fx-center-center`}>
                                <span style={{ color: '#fff' }}>Leave Live</span>
                            </div>
                        </div>
                    </div>
                    <MatDialog open={dialog} close={setDialog} transitionParams={{ 'direction': 'up' }} >
                        <DeviceSetting close={setDialog} />
                    </MatDialog>

                    {/* </div> */}

                    <Swiper
                        modules={[Pagination]}
                        slidesPerView={'1'}
                        // spaceBetween={2}
                        allowSlideNext={'true'}
                        allowSlidePrev={'true'}
                        spaceBetween={50}
                        pagination={{
                            "clickable": true
                        }}
                        count={5}
                        className={styles.mySwiper}



                    >
                        <div className={`${styles.sub_cards_container} fx-row-wrap fx-start-start`}>
                            <SwiperSlide className={`${styles.slide_block}`} style={{ display: "flex" }}>
                                <div className={`${styles.sub_cards} fx-row-wrap fx-start-stretch`}>
                                    {
                                        guests && guests.length > 0 &&
                                        guests.map((guest, i) => (
                                            i < 3 &&
                                            <div className={`${styles.sub_card_item}`} key={`${guest}${i}`}><TileBot peerID={guest} type={'MIN_SCREEN'} /></div>
                                        ))
                                    }
                                </div>
                            </SwiperSlide>
                            <SwiperSlide className={`${styles.slide_block}`} style={{ display: "flex" }}>

                                <div className={`${styles.sub_cards} fx-row-wrap fx-start-start`}>
                                    {
                                        guests && guests.length > 0 &&
                                        guests.map((guest, i) => (
                                            i < 3 &&
                                            <div className={`${styles.sub_card_item}`} key={`${guest}${i}`}><TileBot peerID={guest} type={'MIN_SCREEN'} /></div>
                                        ))
                                    }


                                </div>
                            </SwiperSlide>
                        </div>
                    </Swiper>
                </div >)
                :
                (
                    <div style={{ color: 'white' }}>
                        loading
                    </div>
                )
            }
        </>
    );
}

