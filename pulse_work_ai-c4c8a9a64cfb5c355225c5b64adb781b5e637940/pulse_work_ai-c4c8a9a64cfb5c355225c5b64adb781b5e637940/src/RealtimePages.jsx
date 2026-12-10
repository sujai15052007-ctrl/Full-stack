import React, { useEffect, useRef, useState } from "react";
import { Activity, CheckCircle2, MessageCircle, Send } from "lucide-react";
import { authRequest } from "./auth.js";

function formatTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Just now";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function ActivityDescription({ activity }) {
  const descriptions = {
    created: "created",
    updated: "updated",
    completed: "completed",
    reopened: "reopened",
    deleted: "deleted",
    duplicated: "duplicated",
  };
  return (
    <p>
      <strong>{activity.actor?.name || "A teammate"}</strong>{" "}
      {descriptions[activity.action] || "updated"}{" "}
      <b>{activity.subject}</b>
    </p>
  );
}

export function ActivityFeedPage({ activities, connected, error }) {
  return (
    <section className="realtime-panel" aria-labelledby="activity-feed-title">
      <div className="realtime-panel-heading">
        <div>
          <span className="widget-icon widget-icon-green"><Activity size={16} /></span>
          <div>
            <h2 id="activity-feed-title">Workspace activity</h2>
            <p>{connected ? "Live updates are on" : "Waiting for a live connection"}</p>
          </div>
        </div>
          <span className={`connection-pill${connected ? " connection-pill-live" : ""}`}>
            <span />{connected ? "Live" : "Offline"}
          </span>
      </div>
      {error && <p className="realtime-error" role="alert">{error}</p>}
      {activities.length ? (
        <div className="realtime-list">
          {activities.map((activity) => (
            <article className="realtime-activity" key={activity._id}>
              <span className="realtime-avatar">{activity.actor?.initials || "?"}</span>
              <div>
                <ActivityDescription activity={activity} />
                <time dateTime={activity.createdAt}>{formatTime(activity.createdAt)}</time>
              </div>
              {activity.action === "completed" && <CheckCircle2 size={17} className="activity-check" />}
            </article>
          ))}
        </div>
      ) : (
        <div className="realtime-empty">
          <Activity size={22} />
          <strong>No activity yet</strong>
          <span>Task updates will appear here as your team works.</span>
        </div>
      )}
    </section>
  );
}

function appendUnique(current, message) {
  if (current.some((item) => item._id === message._id)) return current;
  return [...current, message];
}

export function ChatPage({ currentUser, socket, connected, initialRecipientId, onMessageRead }) {
  const [contacts, setContacts] = useState([]);
  const [recipientId, setRecipientId] = useState(initialRecipientId || "");
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState("");
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (initialRecipientId) setRecipientId(initialRecipientId);
  }, [initialRecipientId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  useEffect(() => {
    let active = true;
    authRequest("/users/directory")
      .then((users) => {
        if (!active) return;
        setContacts(users);
        setRecipientId((selected) => {
          if (selected && users.some((user) => user._id === selected)) return selected;
          return users[0]?._id || "";
        });
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoadingContacts(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!recipientId) {
      setMessages([]);
      return undefined;
    }

    let active = true;
    setLoadingMessages(true);
    setError("");
    setMessages([]);
    authRequest(`/messages?with=${encodeURIComponent(recipientId)}`)
      .then((history) => {
        if (active) {
          setMessages((current) => {
            const combined = new Map(current.map((message) => [message._id, message]));
            history.forEach((message) => combined.set(message._id, message));
            return [...combined.values()].sort((left, right) => new Date(left.createdAt) - new Date(right.createdAt));
          });
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoadingMessages(false);
      });
    authRequest(`/messages/${encodeURIComponent(recipientId)}/read`, { method: "PATCH" })
      .then(() => onMessageRead(recipientId))
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });

    return () => {
      active = false;
    };
  }, [recipientId, onMessageRead]);

  useEffect(() => {
    const handleMessage = (message) => {
      if (message.sender?._id === recipientId) {
        setMessages((current) => appendUnique(current, message));
        authRequest(`/messages/${encodeURIComponent(recipientId)}/read`, { method: "PATCH" })
          .then(() => onMessageRead(recipientId))
          .catch((requestError) => setError(requestError.message));
      }
    };
    socket.on("message_notification", handleMessage);
    return () => socket.off("message_notification", handleMessage);
  }, [socket, recipientId, onMessageRead]);

  const sendMessage = (event) => {
    event.preventDefault();
    const trimmed = content.trim();
    if (!recipientId || !trimmed || !connected || sending) return;

    setSending(true);
    setError("");
    socket.timeout(10000).emit(
      "send_message",
      { receiverId: recipientId, content: trimmed },
      (timeoutError, response) => {
        setSending(false);
        if (timeoutError) {
          setError("Message could not be sent. Check your connection and try again.");
          return;
        }
        if (!response?.success) {
          setError(response?.message || "Message could not be sent.");
          return;
        }
        setMessages((current) => appendUnique(current, response.message));
        setContent("");
      },
    );
  };

  const selectedContact = contacts.find((user) => user._id === recipientId);
  const currentUserId = currentUser._id;

  return (
    <section className="chat-panel" aria-label="Workspace messages">
      <aside className="chat-contacts">
        <div className="realtime-panel-heading">
          <div>
            <span className="widget-icon"><MessageCircle size={16} /></span>
            <div><h2>Messages</h2><p>{connected ? "Connected" : "Reconnecting…"}</p></div>
          </div>
        </div>
        {loadingContacts ? <p className="chat-hint">Loading teammates…</p> : contacts.length ? (
          <div className="chat-contact-list">
            {contacts.map((contact) => (
              <button
                type="button"
                className={`chat-contact${recipientId === contact._id ? " chat-contact-active" : ""}`}
                key={contact._id}
                onClick={() => setRecipientId(contact._id)}
              >
                <span className="realtime-avatar">{contact.initials || contact.name.slice(0, 1)}</span>
                <span><strong>{contact.name}</strong><small>{contact.role}</small></span>
              </button>
            ))}
          </div>
        ) : <p className="chat-hint">No other teammates are registered yet.</p>}
      </aside>

      <div className="chat-conversation">
        <header className="chat-conversation-heading">
          <div>
            <h2>{selectedContact?.name || "Select a teammate"}</h2>
            <p>{connected ? "Live conversation" : "Socket disconnected"}</p>
          </div>
          <span className={`connection-pill${connected ? " connection-pill-live" : ""}`}><span />{connected ? "Live" : "Offline"}</span>
        </header>

        <div className="chat-messages" aria-live="polite">
          {loadingMessages ? <p className="chat-hint">Loading conversation…</p> : messages.length ? messages.map((message) => {
            const ownMessage = message.sender?._id === currentUserId;
            return (
              <article className={`chat-message${ownMessage ? " chat-message-own" : ""}`} key={message._id}>
                <p>{message.content}</p>
                <time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time>
              </article>
            );
          }) : (
            <div className="realtime-empty">
              <MessageCircle size={22} />
              <strong>{selectedContact ? "Start the conversation" : "Choose a teammate"}</strong>
              <span>Messages are delivered live and saved to your conversation.</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {error && <p className="realtime-error chat-error" role="alert">{error}</p>}
        <form className="chat-composer" onSubmit={sendMessage}>
          <input
            aria-label="Message"
            autoComplete="off"
            maxLength={2000}
            placeholder={selectedContact ? `Message ${selectedContact.name}…` : "Select a teammate to message"}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            disabled={!selectedContact || !connected || sending}
          />
          <button className="button button-primary" type="submit" disabled={!selectedContact || !content.trim() || !connected || sending}>
            <Send size={15} />{sending ? "Sending…" : "Send"}
          </button>
        </form>
      </div>
    </section>
  );
}
