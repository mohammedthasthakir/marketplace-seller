import React from 'react';
import ReactDOM from 'react-dom';
import './index.scss';
import App from './App';
import reportWebVitals from './reportWebVitals';
import request from './shared/utils/request';
const { PUBLIC_URL } = process.env;



      ReactDOM.render(
        <React.StrictMode>
          <App config={''} />
        </React.StrictMode>,
        document.getElementById('root')
      );


// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
