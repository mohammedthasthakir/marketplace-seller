import { lazy } from 'react';
import { Route, Switch, useRouteMatch } from 'react-router-dom';
import { HMSRoomProvider } from '@100mslive/react-sdk'
const BotStreaming = lazy(() => import('./BotStreaming'));

function BotStreamingRoutes() {
    const routeMatch = useRouteMatch();
    return (
        <HMSRoomProvider>
            {/* <SessionContextProvider> */}
            <Switch>
                <Route exact path={`${routeMatch.path}`} component={BotStreaming} />
                <Route exact path={`${routeMatch.path}/*`} render={() => (<div>No inner home match</div>)} />
            </Switch>
            {/* </SessionContextProvider> */}
        </HMSRoomProvider>
    )
}

export default BotStreamingRoutes
