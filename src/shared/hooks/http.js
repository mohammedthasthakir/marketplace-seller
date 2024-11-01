import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { objectToQuerystring, convertToFormData, parseJSON, checkStatus } from '../utils/common';
import GlobalContext from '../contexts/global';
import { API_PREFIX, API_URL } from '../../config/env';

let prevContoller = null

const useHttp = () => {
  const { config } = useContext(GlobalContext)
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const isMount = useRef(true)
  useEffect(() => () => { isMount.current = false }, [])

  const request = useCallback(async (uri, params = null, options = {}) => {
    prevContoller = new AbortController();
    const { signal } = prevContoller
    setIsLoading(true);
    setError(null);
    try {
      const method = options.method || 'GET';
      let queryParams = ''
      if (params)
        queryParams = `?${objectToQuerystring(params)}`

      let body = null;
      if (options.body && (method === 'POST' || method === 'PUT'))
        if (options.headers && options.headers['Content-Type'] && options.headers['Content-Type'] === 'application/x-www-form-urlencoded')
          body = convertToFormData(options.body)
        else
          body = JSON.stringify(options.body)

      if ([null, undefined].includes(options.headers) || (options.headers && !options.headers.hasOwnProperty('Content-Type'))) {
        if ([null, undefined].includes(options.headers))
          options.headers = {}
        options.headers['Content-Type'] = 'application/json';
      }

      if (options.headers['Content-Type'] === 'application/x-www-form-urlencoded')
        delete options.headers['Content-Type'];

      const opts = {
        method,
        // mode: 'cors', // no-cors, *cors, same-origin
        // cache: 'no-cache', // *default, no-cache, reload, force-cache, only-if-cached
        // credentials: 'same-origin', // include, *same-origin, omit
        // redirect: 'follow', // manual, *follow, error
        // referrerPolicy: 'no-referrer', // no-referrer, *no-referrer-when-downgrade, origin, origin-when-cross-origin, same-origin, strict-origin, strict-origin-when-cross-origin, unsafe-url
        headers: options.headers, // 'Content-Type': 'application/x-www-form-urlencoded'
        body
      }

      const response = await fetch(`${API_URL}${API_PREFIX}${uri}${queryParams}`, { ...opts, signal })
        .then(checkStatus)
        .then(parseJSON)
      if (isMount.current)
        setIsLoading(false);
      return response;
    } catch (error) {
      if (isMount.current) {
        setIsLoading(false);
        setError(error);
      }
    }
  }, [])

  const abort = () => {
    if (prevContoller && prevContoller.signal.aborted === false)
      prevContoller.abort()
  }

  return {
    isLoading,
    error,
    request,
    abort
  }
}

export default useHttp
