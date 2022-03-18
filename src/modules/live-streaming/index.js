import { lazy } from 'react';
import { Route, Switch, useRouteMatch } from 'react-router-dom';
import { HMSRoomProvider } from '@100mslive/react-sdk'

const LiveStreaming = lazy(() => import('./LiveStreaming'));

function LiveStreamingRoutes() {
    const routeMatch = useRouteMatch();
    return (
        <HMSRoomProvider>
            {/* <SessionContextProvider> */}
            <Switch>
                <Route exact path={`${routeMatch.path}`} component={LiveStreaming} />
                <Route exact path={`${routeMatch.path}/*`} render={() => (<div>No inner home match</div>)} />
            </Switch>
            {/* </SessionContextProvider> */}
        </HMSRoomProvider>
    )
}

export default LiveStreamingRoutes
