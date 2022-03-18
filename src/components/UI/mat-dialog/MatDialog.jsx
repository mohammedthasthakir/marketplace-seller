import React, { forwardRef, useRef } from 'react'
import Slide from "@mui/material/Slide";
import Dialog from '@mui/material/Dialog';
import { Theme } from '@mui/material/styles';
import styles from './MatDialog.module.scss';
import { ThemeProvider, makeStyles } from '@mui/styles';
import { DialogContent } from '@mui/material';

const Transition = forwardRef((props, reference) => {

    return <Slide direction={props?.direction || 'down'} ref={reference} {...props} />;
});

const useStyles = makeStyles({
    backDrop: {
        background: 'rgba(20, 28, 26, 0.5)',
        backdropFilter: 'blur(20px)',

    },
    dialog: {

        float: 'right',
        position: 'absolute',
        bottom: '6rem',
        right: 0,
    }

});

export default function MatDialog({ children, transitionParams, open, close, maxWidth, sideDialog = false }) {
    const classes = useStyles();

    return (
        <Dialog
            open={open}
            PaperProps={{
                style: { borderRadius: 0 }
            }}
            classes={{
                paper: sideDialog ? classes.dialog : classes.default
            }}
            TransitionComponent={Transition}
            TransitionProps={transitionParams}
            onClose={() => close(false)}
            scroll={'body'}
            maxWidth={maxWidth}
            // sx={{
            //     bgcolor: '#141C1A',
            //     backdropFilter: "blur(5px)",
            //     boxShadow:' 0px 0px 44px rgba(255, 255, 255, 0.5)',
            // }}

            BackdropProps={{
                classes: {
                    root: classes.backDrop
                }
            }}

        >
            {children}
        </Dialog>
    )
}
