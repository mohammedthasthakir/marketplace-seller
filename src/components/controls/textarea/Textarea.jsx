import React, { useState } from 'react'
import PropTypes from 'prop-types'
import { validator } from '../shared/validator'
import './Textarea.scss'
import styles from '../shared/style.module.scss'

function Textarea({ field }) {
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
                <textarea
                    name={field.fieldColumn}
                    value={value}
                    onChange={valueChanges}
                    onBlur={() => setIsTouched(true)}
                    readOnly={field.isReadonly}
                    disabled={field.isReadonly} />
                {
                    (error && isTouched) ? <span className={`${styles['error-msg']}`}>{error.msg}</span> : ''
                }
            </div>
        </div>
    )
}

Textarea.propTypes = {
    field: PropTypes.shape({
        fieldKey: PropTypes.string,
        fieldType: PropTypes.string.isRequired,
        fieldColumn: PropTypes.string.isRequired,
        fieldCaption: PropTypes.string,
        additionMetaData: PropTypes.object,
        pattern: PropTypes.string,
        patternMsg: PropTypes.string,
        placeholder: PropTypes.string,
        value: PropTypes.any,
        isRequired: PropTypes.bool,
        isReadonly: PropTypes.bool,
        isHidden: PropTypes.bool,
        error: PropTypes.any
    })
}

export default Textarea

