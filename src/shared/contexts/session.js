import React, { useEffect, useState } from "react";
import Loader from "../../components/UI/loader/Loader";
import useHttp from "../hooks/http";
import { queryStringToJson } from "../utils/common";
import { SESSIONSTATE } from "../utils/constant";
const queryParams = queryStringToJson(window.location.search);

const SessionContext = React.createContext({
  sessionState: SESSIONSTATE.waiting,
  changeSessionState: () => { },
  onGoingWorkoutPlan: {},
  changeOnGoingWorkoutPlan: () => { },
  upComingWorkoutPlan: {},
  changeUpComingWorkoutPlan: () => { },
  onGoingWorkout: {},
  changeOnGoingWorkout: () => { },
  upComingWorkout: {},
  changeUpComingWorkout: () => { },
  isTraineeInjured: false,
  changeTraineeInjuredState: () => { },
  activeSidebarComponent: { key: 'WORKOUT', metaData: {} },
  changeActiveSidebarComponent: () => { },
  injuredPeers: [],
  changeInjuredPeers: () => { },
  requestedPeers: [],
  changeRequestedPeers: () => { },
  sessionDetails: null,
  changeSessionDetails: () => { },
  musicPlayback: true,
  changeMusicPlayback: () => { },
  injuredInWaitingRoom: false,
  changeInjuredInWaitingRoom: () => { },
  traineeTab: { key: 'SESSION', metaData: {} },
  changeTraineeTab: () => { },
  reportTrainer: false,
  changeReportTrainer: () => { },
  waitingRoomTab: { key: 'SESSION_PLAN', metaData: {} },
  changeWaitingRoomTab: () => { },
  responsiveTraineeComponent: { key: 'SESSION', metaData: {} },
  changeResponsiveTraineeComponent: () => { },
  oneToOne: {},
  changeOneToOne: () => { },
  informationContent: { key: 'WORKOUT_STARTING', metaData: {} },
  changeInformationContent: () => { },
  groupPhotoMode: false,
  changeGroupPhotoMode: () => { },
  joinedEarly: false,
  changeJoinedEarly: () => { }
});

export const SessionContextProvider = (props) => {
  const [sessionState, setSessionState] = useState(() => {
    let state = sessionStorage.getItem('sessionState')
    if ([null, undefined, ''].includes(state))
      return SESSIONSTATE.waiting
    else
      return state
  });
  const [onGoingWorkoutPlan, setOnGoingWorkoutPlan] = useState(() => {
    let onGoingPlan = sessionStorage.getItem('onGoingWorkoutPlan')
    onGoingPlan = JSON.parse(onGoingPlan)
    if ([null, undefined, ''].includes(onGoingPlan))
      return null
    else
      return onGoingPlan
  });
  const [upComingWorkoutPlan, setUpComingWorkoutPlan] = useState(() => {
    let upComingPlan = sessionStorage.getItem('upComingWorkoutPlan')
    upComingPlan = JSON.parse(upComingPlan)
    if ([null, undefined, ''].includes(upComingPlan))
      return null
    else
      return upComingPlan
  });
  const [onGoingWorkout, setOnGoingWorkout] = useState(() => {
    let onGoingWorkoutStored = sessionStorage.getItem('onGoingWorkout')
    onGoingWorkoutStored = JSON.parse(onGoingWorkoutStored)
    if ([null, undefined, ''].includes(onGoingWorkoutStored))
      return null
    else
      return onGoingWorkoutStored
  });
  const [upComingWorkout, setUpComingWorkout] = useState(() => {
    let upComingWorkoutStored = sessionStorage.getItem('upComingWorkout')
    upComingWorkoutStored = JSON.parse(upComingWorkoutStored)
    if ([null, undefined, ''].includes(upComingWorkoutStored))
      return null
    else
      return upComingWorkoutStored
  });
  const [isTraineeInjured, setisTraineeInjured] = useState(false);
  const [sessionDetails, setSessionDetails] = useState(() => {
    let sessionDetailStored = sessionStorage.getItem('sessionDetails')
    sessionDetailStored = JSON.parse(sessionDetailStored)
    if ([null, undefined, ''].includes(sessionDetailStored))
      return null
    else
      return sessionDetailStored
  });
  const [activeSidebarComponent, setActiveSidebarComponent] = useState({ key: 'WORKOUT', metaData: {} })
  const [injuredPeers, setInjuredPeers] = useState([])
  const [requestedPeers, setRequestedPeers] = useState([])
  const [musicPlayback, setMusicPlayback] = useState(true)
  const [injuredInWaitingRoom, setInjuredInWaitingRoom] = useState(false)
  const [traineeTab, setTraineeTab] = useState({ key: 'SESSION', metaData: {} })
  const [waitingRoomTab, setWaitingRoomTab] = useState({ key: 'SESSION_PLAN', metaData: {} })
  const [reportTrainer, setReportTrainer] = useState(false)
  const [oneToOne, setOneToOne] = useState()
  const [responsiveTraineeComponent, setResponsiveTraineeComponent] = useState({ key: 'SESSION', metaData: {} })
  const [informationContent, setInformationContent] = useState({ key: 'WORKOUT_STARTING', metaData: {} })
  const { isLoading: apiLoader, error: apiError, request: apiRequest, abort: apiAbort } = useHttp()
  const [groupPhotoMode, setGroupPhotoMode] = useState(false)
  const [joinedEarly, setJoinedEarly] = useState(false)

  const getCurrentSessionDetails = async () => {
    if ([null, undefined, ''].includes(sessionDetails)) {
      let token = sessionStorage.getItem('token')
      let sessionID = sessionStorage.getItem('sessionID')
      if ([null, undefined, ''].includes(sessionID))
        sessionID = 63;
      const details = await apiRequest(`livesession/${sessionID}`, null, { headers: { token: token } })
      console.log(details, 'details of sesion', sessionID)
      changeSessionDetails(details)
    }
  }

  useEffect(() => {
    if (![null, undefined, ''].includes(queryParams.token)) {
      // localStorage.setItem('token', queryParams.token)
      // localStorage.setItem('sessionID', queryParams.sessionID)
      getCurrentSessionDetails();
    }
  }, [])


  const changeSessionState = (value) => {
    setSessionState(value)
  }

  const changeOnGoingWorkoutPlan = (value) => {
    setOnGoingWorkoutPlan(value)
  }

  const changeUpComingWorkoutPlan = (value) => {
    setUpComingWorkoutPlan(value)
  }

  const changeTraineeInjuredState = (value) => {
    setisTraineeInjured(value)
  }

  const changeActiveSidebarComponent = (value) => {
    setActiveSidebarComponent(value)
  }

  const changeRequestedPeers = (value) => {
    setRequestedPeers(value)
  }

  const changeInjuredPeers = (value) => {
    setInjuredPeers(value)
  }

  const changeSessionDetails = (value) => {
    setSessionDetails(value)
  }

  const changeMusicPlayback = (value) => {
    setMusicPlayback(value)
  }

  const changeInjuredInWaitingRoom = (value) => {
    setInjuredInWaitingRoom(value)
  }

  const changeTraineeTab = (value) => {
    setTraineeTab(value)
  }

  const changeReportTrainer = (value) => {
    setReportTrainer(value)
  }

  const changeWaitingRoomTab = (value) => {
    setWaitingRoomTab(value)
  }

  const changeResponsiveTraineeComponent = (value) => {
    setResponsiveTraineeComponent(value)
  }

  const changeOnGoingWorkout = (value) => {
    setOnGoingWorkout(value)
  }

  const changeUpComingWorkout = (value) => {
    setUpComingWorkout(value)
  }

  const changeOneToOne = (value) => {
    setOneToOne(value)
  }

  const changeInformationContent = (value) => {
    setInformationContent(value)
  }

  const changeGroupPhotoMode = (value) => {
    setGroupPhotoMode(value)
  }

  const changeJoinedEarly = (value) => {
    setJoinedEarly(value)
  }

  const initialContextValue = {
    sessionState,
    changeSessionState,
    onGoingWorkoutPlan,
    changeOnGoingWorkoutPlan,
    upComingWorkoutPlan,
    changeUpComingWorkoutPlan,
    isTraineeInjured,
    changeTraineeInjuredState,
    activeSidebarComponent,
    changeActiveSidebarComponent,
    injuredPeers,
    changeInjuredPeers,
    requestedPeers,
    changeRequestedPeers,
    sessionDetails,
    changeSessionDetails,
    musicPlayback,
    changeMusicPlayback,
    injuredInWaitingRoom,
    changeInjuredInWaitingRoom,
    traineeTab,
    changeTraineeTab,
    reportTrainer,
    changeReportTrainer,
    waitingRoomTab,
    changeWaitingRoomTab,
    responsiveTraineeComponent,
    changeResponsiveTraineeComponent,
    onGoingWorkout,
    changeOnGoingWorkout,
    upComingWorkout,
    changeUpComingWorkout,
    oneToOne,
    changeOneToOne,
    informationContent,
    changeInformationContent,
    groupPhotoMode,
    changeGroupPhotoMode,
    joinedEarly,
    changeJoinedEarly
  }
  return (
    <>
      {
        !sessionDetails ?
          <div style={{ height: '100%' }} className={`fx-grow fx-shrink fx-column fx-center-center`}>
            <Loader loaderMessage={'Please Wait ...'} />
          </div>
          :
          <SessionContext.Provider value={initialContextValue}>
            {props.children}
          </SessionContext.Provider>
      }
    </>
  )
};

export default SessionContext;
