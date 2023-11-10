// import logo from './assets/svg/logo.svg';
import './App.scss';
import Routes from './Routes';
import { GlobalContextProvider } from './shared/contexts/global';
import { HMSRoomProvider } from '@100mslive/react-sdk'
function App() {
  let config={
  "MODE": "dev",
  "API_URL": "https://hustlenode.dev.betabasket.net",
  "API_PREFIX": "/",
  "SOCKET_URL": "https://messaging.dev.betabasket.net",
  "APP_ACCESS_KEY": "62e0d2f8c16640065695eade",
  "APP_SECRET": "XqtsB33GrPCuUDv44q3qV_qkB2qm4MBxbrpfT4FTx1rWmPexuzsGm6lQ8ZMMIOFElhCNhQ1Yg6qAx4LUKfodS9mm-V4jfkXNQXuS0cLzDmynOoXmrPDMhzUM10grwNgiKtQ49UhWyBcxwWkcif46cG4VSdncLs_Cn1IeM2k5tGE=",
  "DOMAINID": "hustlemessaging_dev",
  "ROLE": "beam",
  "HMS_ROLE_CONDITION": {
    "skipRole": [
      "beam"
    ],
    "bigScreenRole": "trainer",
    "smallScreenRole": [
      "influencer",
      "player"
    ]
  },
  "APP_KEY": "gdSDFGsDSSFwekjasfvASDFGAsdknasfdASDFniasvbkjasdvsdASDF"
}

  // const hmsActions = useHMSActions()

  // useEffect(() => {
  //   window.onunload = () => {
  //     (async () => {
  //       try {
  //         await hmsActions.leave();
  //       }
  //       catch (error) {
  //         console.log(error);
  //       }
  //     })();
  //   };
  // }, [hmsActions]);


  return (
    <GlobalContextProvider config={config}>
      <HMSRoomProvider>
        < Routes ></Routes>
      </HMSRoomProvider>
    </GlobalContextProvider >
  );
}

export default App;
