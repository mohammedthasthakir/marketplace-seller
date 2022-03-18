import { useHMSActions, useHMSStore, selectHMSMessages, selectHMSMessagesCount, selectUnreadHMSMessagesCount } from '@100mslive/react-sdk';
import React, { useEffect } from 'react'
import "./style.module.scss";

const MessageTile = ({ data }) => {
  const hmsActions = useHMSActions()
  useEffect(() => {
    hmsActions.setMessageRead(true, data?.id)
  }, [])

  return (
    <div>
      <div>{data?.senderName}</div>
      <div>{data?.message}</div>
    </div>
  )
}

export default function Conversation() {
  const messages = useHMSStore(selectHMSMessages)
  const totalMsgCount = useHMSStore(selectHMSMessagesCount)
  const unreadMsgCount = useHMSStore(selectUnreadHMSMessagesCount)
  const hmsActions = useHMSActions()
  console.log(messages, totalMsgCount, unreadMsgCount);

  const submit = (e) => {
    e.preventDefault();
    let formData = new FormData(e.target);
    const message = formData.get('message');
    if (message) {
      console.log('Form valid')
      hmsActions.sendMessage(message);
      e.target.reset()
    } else {
      console.log('Form not valid')
    }
  }

  return (
    <div>
      <div>
        <span>Total messages: {totalMsgCount}</span>&nbsp;
        <span>Unread messages: {unreadMsgCount}</span>
      </div>
      <div>
        {
          (messages.length > 0) &&
          (
            messages.map((item) => {
              return (
                <MessageTile key={item.id} data={item} />
              )
            })
          )
        }
        {
          (messages.length === 0) &&
          <div>No messages to display.</div>
        }
      </div>
      <div className="conversation-form fx-column fx-start-stretch">
        <form onSubmit={submit} className="fx-column fx-start-stretch">
          <textarea name="message" id="message" rows="5"></textarea>
          <div className="fx-row fx-end-center">
            <button type="submit">Send</button>
          </div>
        </form>
      </div>
    </div>
  )
}
