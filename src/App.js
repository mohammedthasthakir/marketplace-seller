// import logo from './assets/svg/logo.svg';
import './App.scss';
import Routes from './Routes';
import { GlobalContextProvider } from './shared/contexts/global';
import { HMSRoomProvider } from '@100mslive/react-sdk'
function App({ config }) {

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
