import React, { useState } from 'react'
import { validator } from '../shared/validator'
import { shape, string, object, any, bool, array } from 'prop-types'
import DDClass from "./Dropdown.module.scss";
import styles from '../shared/style.module.scss'

function Dropdown({ field }) {
  if (!field || [null, undefined].includes(field.options))
    field.options = []
  const [value, setValue] = useState(() => {
    if ([null, undefined].includes(field.value))
      return ""
    else
      return field.value
  })
  const [error, setError] = useState(() => {
    let validatorErr = validator(field, field.value);
    field.error = validatorErr;
    return validatorErr;
  })
  const [isTouched, setIsTouched] = useState(false)

  const valueChanges = (e) => {
    let validatorErr = null;
    if (e && e.target) {
      let { value: data } = e.target
      if (field.isReadonly)
        data = field.value
      field.value = (![null, undefined, ''].includes(data)) ? data : null
      validatorErr = validator(field, data);
      setError(validatorErr)
      setValue(data)
    }
    field.error = validatorErr;
  }

  return (
    <div className="fx-column fx-start-stretch fx-5">
      {([null, undefined].includes(field.additionMetaData) || (field.additionMetaData && (field.additionMetaData.showLable || [null, undefined].includes(field.additionMetaData.showLable)))) && <label htmlFor={field.fieldCaption}>{field.fieldCaption}</label>}
      <div className="fx-column fx-start-stretch">
        <select
          name={field.fieldColumn}
          value={value}
          onChange={valueChanges}
          onBlur={() => setIsTouched(true)}
          readOnly={field.isReadonly}
          disabled={field.isReadonly} >
          <option value="" disabled hidden>{([null, undefined, ''].includes(field.placeholder)) ? field.fieldCaption : field.placeholder}</option>
          {!field.isRequired && <option value="">None</option>}
          {
            field.options.map((item, i) => (
              <option key={`option_${item.key}_${i}`} value={item.key}>{item.caption}</option>
            ))
          }
        </select>
        {
          (error && isTouched) ? <span className={`${styles['error-msg']}`}>{error.msg}</span> : ''
        }
      </div>
    </div>
  )

  // const [showOptions, setShowOptions] = useState(false)

  // const onSelect = (item) => {
  //   console.log(item);
  // }

  // return (
  //   <div className={`fx-column fx-start-stretch ${DDClass.dd}`}>
  //     <div className={`fx-row fx-space-between-center ${DDClass['dd-selected']}`}>
  //       <span className={`${DDClass['dd-value']}`}>Selected Value</span>
  //       <span className={`fx-row fx-center-center ${DDClass['drop-arrow']}`} onClick={() => setShowOptions(!showOptions)}>v</span>
  //     </div>
  //     <ul className={`fx-column fx-start-stretch ${DDClass['dd-ops']} ${!showOptions ? DDClass.hide : ''}`}>
  //       {
  //         field.options.map((item, i) => (
  //           <li key={`dropdown_option_${i}`} className={`fx-column fx-start-stretch ${DDClass['dd-ops-item']}`} onClick={() => onSelect(item)}>{item.caption}</li>
  //         ))
  //       }
  //     </ul>
  //   </div>
  // )
}

Dropdown.propTypes = {
  field: shape({
    fieldKey: string,
    fieldType: string.isRequired,
    fieldColumn: string.isRequired,
    fieldCaption: string,
    additionMetaData: object,
    options: array,
    placeholder: string,
    value: any,
    isRequired: bool,
    isReadonly: bool,
    isHidden: bool,
    error: any
  })
}

export default Dropdown

