import { useDevices, DeviceType } from '@100mslive/react-sdk';
import React from 'react';
import styles from './DeviceSetting.module.scss'


export default function DeviceSetting({ close }) {
    const { allDevices, selectedDeviceIDs, updateDevice } = useDevices();
    const { videoInput, audioInput, audioOutput } = allDevices;
    console.log(allDevices)

    return (
        <div className={`${styles.device_block} fx-column fx-start-stretch`}>
            <div className={`${styles.phase1}  fx-column fx-start-stretch fx-5`} >
                <p className={`${styles.title} fx-row fx-center-center`}>Device Settings</p>
                <p className={`${styles.injury_desc} fx-row fx-center-center`}>Please a select a device if you wish to change</p>
            </div>
            <div className={`${styles.phase2}`} >
                <p style={{ color: 'white' }}>Camera:</p>
                <select onChange={(e) => updateDevice({ deviceId: e.target.value, deviceType: DeviceType.videoInput })}>
                    {
                        videoInput && videoInput.length > 0 &&
                        videoInput.map((device, i) => (
                            <option key={i} value={device?.deviceId} selected={device?.deviceId === selectedDeviceIDs.videoInput}>{device?.label}</option>
                        ))
                    }
                </select>
                <br />  <br />
                <p style={{ color: 'white' }}  > MicroPhone:</p>
                <select onChange={(e) => updateDevice({ deviceId: e.target.value, deviceType: DeviceType.audioInput })}>
                    {
                        audioInput && audioInput.length > 0 &&
                        audioInput.map((device, i) => (
                            <option key={i} value={device?.deviceId} selected={device?.deviceId === selectedDeviceIDs.audioInput ? true : false}>{device?.label}</option>
                        ))
                    }
                </select>
                <br />  <br />
                <p style={{ color: 'white' }}>Audio Output:</p>
                <select onChange={(e) => updateDevice({ deviceId: e.target.value, deviceType: DeviceType.audioOutput })}>
                    {
                        audioOutput && audioOutput.length > 0 &&
                        audioOutput.map((device, i) => (
                            <option key={i} value={device?.deviceId} selected={device?.deviceId === selectedDeviceIDs.audioOutput ? true : false}>{device?.label}</option>
                        ))
                    }
                </select>
                <br />   <br />
                <div className={` fx-row fx-center-center`}>
                    <button className={`${styles.prime_btn}`} onClick={() => close(false)}>
                        Done
                    </button>
                </div>
            </div>
        </div >
    );
}

