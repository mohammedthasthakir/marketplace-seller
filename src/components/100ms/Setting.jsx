import React, { useEffect, useState } from 'react'
import { formValueProcess } from '../../shared/utils/common';
import FormGroup from "../UI/form-group/FormGroup";
import styles from "./style.module.scss";

export default function Setting({ camera, microphone, onComplete }) {
  const [fieldArray, setFieldArry] = useState([]);
  useEffect(() => {

    const microphones = {
      fieldKey: 'microphones',
      fieldType: 'dropdown',
      fieldColumn: 'microphone',
      fieldCaption: 'Microphones',
      additionMetaData: {},
      options: [],
      value: microphone || null,
      isRequired: true
    }
    const speakers = {
      fieldKey: 'speakers',
      fieldType: 'dropdown',
      fieldColumn: 'speaker',
      fieldCaption: 'Speakers',
      additionMetaData: {},
      options: [],
      value: null,
      isRequired: true
    }
    const cameras = {
      fieldKey: 'cameras',
      fieldType: 'dropdown',
      fieldColumn: 'camera',
      fieldCaption: 'Cameras',
      additionMetaData: {},
      options: [],
      value: camera || null,
      isRequired: true
    }
    if (navigator.mediaDevices)
      navigator.mediaDevices.enumerateDevices().then((devices) => {
        if (devices)
          devices.forEach((item) => {
            if (item.kind === 'audioinput') {
              if (item.deviceId === 'default' && !microphones.value)
                microphones.value = item.deviceId
              microphones.options.push({
                key: item.deviceId,
                caption: item.label
              })
            } else
              if (item.kind === 'audiooutput') {
                if (item.deviceId === 'default' && !speakers.value)
                  speakers.value = item.deviceId
                speakers.options.push({
                  key: item.deviceId,
                  caption: item.label
                })
              } else
                if (item.kind === 'videoinput') {
                  if (item.deviceId === 'default' && !cameras.value)
                    cameras.value = item.deviceId
                  cameras.options.push({
                    key: item.deviceId,
                    caption: item.label
                  })
                }
          })
        setFieldArry([
          cameras,
          microphones,
          speakers
        ])
        console.log(devices);
      }).catch((err) => console.log(err));
  }, [camera, microphone, onComplete])

  const onSubmit = (e) => {
    e.preventDefault();
    let formData = formValueProcess(fieldArray, e.target);
    console.log(formData);
    if (formData.isValid) {
      onComplete(formData.values)
    }
  }

  return (
    <div className={`${styles.settings}  fx-column fx-start-stretch fx-20`}>
      <p className={styles.title}>Settings</p>
      <form onSubmit={onSubmit} autoComplete="off" >
        <div className={`fx-column fx-start-stretch fx-15`}>
          <div className={`fx-column fx-start-stretch fx-5`}>
            {
              <FormGroup fields={fieldArray} />
            }
          </div>
          <div className="fx-row fx-center-center">
            <button type="submit">Okay</button>
          </div>
        </div>
      </form>
    </div>
  )
}
