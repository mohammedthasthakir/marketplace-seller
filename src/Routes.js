import React, { Suspense, lazy, useContext, useEffect } from 'react';

import { BrowserRouter as Router, Redirect, Route, Switch } from 'react-router-dom';


const botStreaming = lazy(() => import('./modules/bot-streaming/index'))
const liveStreaming = lazy(() => import('./modules/live-streaming/index'))
const sessionListing = lazy(() => import('./modules/session-listing/SessionListing'))


const Routes = () => {
  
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
  // const authContext = useContext(AuthContext)
  // const isLogin = authContext.isLogin
  return (
    <Router>
      <Suspense fallback={<div>Loading</div>}>
        <Switch>
          <Route path="/bot-streaming" component={botStreaming} />
          <Route path="/session-listing" component={sessionListing} />
          <Route path="/live-streaming" component={liveStreaming} />
          {/* <Route path="/chat-loadtest" component={chatLoadTest} />
          <Route path="/chat-receiver" component={chatReceiver} /> */}
          <Route path="*">
            <Redirect to="/" />
          </Route>
        </Switch>
      </Suspense>
    </Router>
  )
};

export default Routes
