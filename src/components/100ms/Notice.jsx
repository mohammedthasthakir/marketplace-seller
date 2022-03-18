import { useEffect, useState } from 'react';
import { useHMSNotifications, HMSNotificationTypes, useHMSActions } from '@100mslive/react-sdk';
import { NotificationTile } from "../notification/Notification";
import styles from "./style.module.scss";

const Notice = () => {
  const hmsActions = useHMSActions();
  const notification = useHMSNotifications();
  const [notificationList, setNotification] = useState([])

  const onRemove = (data, index) => {
    const newNotification = [...notificationList];
    newNotification.splice(index, 1)
    setNotification(newNotification)
  }

  useEffect(() => {
    console.log(notification);
    if (!notification) {
      return;
    }
    notificationHandler();
  }, [notification]);

  const notificationHandler = async () => {
    let injectNotification = { ...notification };
    switch (notification.type) {
      case HMSNotificationTypes.PEER_JOINED: {
        console.log(`${notification.data.name} joined`);
        injectNotification.displayMsg = `${notification.data.name} joined`;
        break;
      }
      case HMSNotificationTypes.PEER_LEFT: {
        console.log(`${notification.data.name} left`);
        injectNotification.displayMsg = `${notification.data.name} left`;
        break;
      }
      case HMSNotificationTypes.NEW_MESSAGE: {
        console.log(
          `${notification.data.message} received from ${notification.data.senderName}`
        );
        injectNotification.displayMsg = `New message from ${notification.data.senderName}`;
        break;
      }
      case HMSNotificationTypes.ERROR: {
        console.log('[Error]', notification.data);
        if (notification.data?.code === 3008) {
          console.log('error received')
          // await hmsActions.unblockAudio();
        }
        // injectNotification.displayMsg = `${notification.data.name} joined`;
        break;
      }
      case HMSNotificationTypes.RECONNECTED: {
        console.log('[Reconnected]');
        // injectNotification.displayMsg = `${notification.data.name} joined`;
        break;
      }
      case HMSNotificationTypes.RECONNECTING: {
        console.log('[Reconnecting]', notification.data);
        // injectNotification.displayMsg = `${notification.data.name} joined`;
        break;
      }
      case HMSNotificationTypes.TRACK_ADDED: {
        console.log('[TRACK_ADDED]', notification.data);
        // injectNotification.displayMsg = `${notification.data.name} joined`;
        break;
      }
      case HMSNotificationTypes.TRACK_REMOVED: {
        console.log('[TRACK_REMOVED]', notification.data);
        // injectNotification.displayMsg = `${notification.data.name} joined`;
        break;
      }
      case HMSNotificationTypes.TRACK_MUTED: {
        console.log('[TRACK_MUTED]');
        // injectNotification.displayMsg = `${notification.data.name} joined`;
        break;
      }
      case HMSNotificationTypes.TRACK_UNMUTED: {
        console.log('[TRACK_UNMUTED]');
        // injectNotification.displayMsg = `${notification.data.name} joined`;
        break;
      }
      case HMSNotificationTypes.CHANGE_TRACK_STATE_REQUEST: {
        console.log('[CHANGE_TRACK_STATE_REQUEST]');
        const { requestedBy, track, enabled } = notification.data;
        // Unmute Request
        if (enabled) {
          await hmsActions.setEnabledTrack(track.id, enabled);
        } else {
          // Mute Request
          // Show toast to user
        }
        break;
      }
      case HMSNotificationTypes.CHANGE_MULTI_TRACK_STATE_REQUEST: {
        console.log('[CHANGE_MULTI_TRACK_STATE_REQUEST]');
        const { requestedBy, tracks, type, source, enabled } = notification.data;
        // Unmute Request
        if (enabled) {
          tracks.forEach(async (track) => await hmsActions.setEnabledTrack(track.id, enabled))
        } else {
          // Mute Request
          // Show toast to user
        }
        break;
      }
      case HMSNotificationTypes.PLAYLIST_TRACK_ENDED: {
        console.log('ended', notification.data)
        break
      }
      case HMSNotificationTypes.ROOM_ENDED: {
        console.log('SESSION END', notification.data)
        break
      }
      case HMSNotificationTypes.METADATA_UPDATED: {
        console.log('updated peer', notification.data)
        break
      }



      default: {
        break;
      }
    }

    setNotification([...notificationList, injectNotification])
  }

  return (
    <div id={styles['hms-notification']}>
      {
        notificationList.map((item, i) => <NotificationTile key={`${item.type}_${item.id}_${i}`} notification={item} index={i} onRemove={onRemove} clearTimer={10000} />)
      }
    </div>
  )
}

export default Notice;
