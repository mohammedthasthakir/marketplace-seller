import React, { useContext, useEffect, useState } from "react";
import request from "../utils/request";
import GlobalContext from "./global";
import useHttp from "../hooks/http";
import { queryStringToJson } from "../utils/common";
import Loader from "../../components/UI/loader/Loader";
const queryParams = queryStringToJson(window.location.search);

const AuthContext = React.createContext({
  // token: null,
  isLogin: false,
  login: (value, userInfo) => { },
  logout: () => { },
  currentUser: null
});

export const AuthContextProvider = (props) => {
  const { config } = useContext(GlobalContext)
  // const [token, setToken] = useState(localStorage.getItem('token'))
  const { isLoading: apiLoader, error: apiError, request: apiRequest, abort: apiAbort } = useHttp()
  // const [currentUser, setCurrentUser] = useState(() => {
  //   const user = localStorage.getItem('user')
  //   if (user) return JSON.parse(user)
  //   else return null
  // })
  const [currentUser, setCurrentUser] = useState(null)

  const getCurrentUser = async () => {
    let token = sessionStorage.getItem('token')
    const details = await apiRequest(`authentication/usersessiondetails`, null, { headers: { token: token } })
    console.log(details)
    setCurrentUser(details)
  }

  useEffect(() => {
    if (![null, undefined, ''].includes(queryParams.token)) {
      sessionStorage.setItem('token', queryParams.token)
      sessionStorage.setItem('sessionID', queryParams.sessionID)
      getCurrentUser();
    }
  }, [])

  // const isLogin = !!token;

  // const getCurrentUser = async () => {
  //   if (token) {
  //     // const resp = await request(`${config.API_URL}${config.API_PREFIX}`, 'todos')
  //     // setCurrentUser({
  //     //   user: 'System'
  //     // });
  //   }
  // }

  // useEffect(() => {
  //   getCurrentUser();
  // }, [token])

  // const loginHandler = (value, userInfo) => {
  //   if (value) {
  //     localStorage.setItem('token', value)
  //     localStorage.setItem('user', JSON.stringify(userInfo))
  //     setCurrentUser(userInfo)
  //     setToken(value)
  //   }
  // }

  // const logoutHandler = () => {
  //   localStorage.removeItem('token')
  //   setToken(null)
  //   setCurrentUser(null)
  // }

  const initialContextValue = {
    // token,
    // isLogin,
    // login: loginHandler,
    // logout: logoutHandler,
    currentUser
  }

  return (
    <>
      {
        !currentUser ?
        <div style={{ height:'100%' }} className={`fx-grow fx-shrink fx-column fx-center-center`}>
        <Loader   loaderMessage={'Fetching...'} />
        </div>
          :
          <AuthContext.Provider value={initialContextValue}>
            {props.children}
          </AuthContext.Provider>
      }
    </>
  )
}
export default AuthContext;
