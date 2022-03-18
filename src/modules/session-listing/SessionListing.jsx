import React from 'react';
import styles from './SessionListing.module.scss'
import useHelper from '../../shared/hooks/helper';

export default function SessionListing() {
    const { changeURLTo } = useHelper();

    const onClickedSessionHandler = (sessionID) => {
        changeURLTo(`live-streaming?roomID=${sessionID}`)
    }

    return (
        <div>
            <button style={{ color: 'red' }} onClick={() => onClickedSessionHandler('62224b7044ae04b51cafd858')}>Start An Instant session</button>
        </div>
    );
}

