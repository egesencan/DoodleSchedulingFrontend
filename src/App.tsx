import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import styled, { keyframes } from "styled-components";
import type { ChatMessage } from "./api/types";
import { createMessage, getMessages } from "./api/messages";
import bodyBg from "./assets/body-bg.png";
import { decodeHtmlEntities } from "./utils/decodeHtmlEntities";
import { formatTimestamp } from "./utils/formatTimestamp";
import { formatRelativeTime } from "./utils/formatRelativeTime";

const AppContainer = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-image: url(${bodyBg});
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  max-height: 100vh;
`;

const MainSection = styled.div`
  flex-grow: 1;
  min-height: 0;
  align-self: center;
  display: flex;
  flex-direction: column;
  max-width: 640px;
  width: 100%;
  padding: 24px;
  gap: 16px;
  overflow-y: auto;
  position: relative;
`;

const BottomSection = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #3798d4;
`;

const InputSection = styled.form`
  max-width: 640px;
  width: 100%;
  display: flex;
  gap: 8px;
  padding: 8px;
`;

const Input = styled.input`
  flex-grow: 1;
  padding: 8px;
  border: 1px solid #2e77a4;
  border-radius: 4px;
  caret-color: #2e77a4;
  &:focus-visible {
    outline: none;
    border-color: #1c5a7a;
    caret-color: #1c5a7a;
    box-shadow: 0 0 0 3px rgba(46, 119, 164, 0.35);
  }
`;

const Button = styled.button`
  padding: 8px 16px;
  background-color: #f7876d;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;

  &:hover {
    background-color: #d96c55;
  }
`;

const MessageBubble = styled.div<{ isOwnMessage: boolean }>`
  position: relative;
  background-color: ${(props) => (props.isOwnMessage ? "#FCF6C5" : "#FFFFFF")};
  padding: 16px;
  border: 1px solid #ccc;
  border-radius: 5px;
  margin: 0px 24px;
  align-self: ${(props) => (props.isOwnMessage ? "flex-end" : "flex-start")};
  max-width: 70%;
  display: flex;
  flex-direction: column;
`;

const GrayText = styled.div<{ align?: "left" | "right" }>`
  color: #595959;
  font-size: 0.8rem;
  margin-top: 4px;
  text-align: ${(props) => props.align || "left"};
`;

const ErrorNotification = styled.div`
  background-color: #fdecea;
  color: #b3261e;
  border: 1px solid #b3261e;
  border-radius: 4px;
  padding: 8px 16px;
  margin: 8px 24px 0;
  text-align: center;
  font-size: 0.9rem;
`;

const VisuallyHidden = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`;

const spin = keyframes`
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
`;

const SpinnerContainer = styled.div`
  display: flex;
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  justify-content: center;
  padding: 8px 0;
`;

const Spinner = styled.div`
  width: 20px;
  height: 20px;
  border: 3px solid #ccc;
  border-top-color: #2e77a4;
  border-radius: 50%;
  animation: ${spin} 0.7s linear infinite;
`;

const SHOW_RELATIVE_TIMESTAMPS = false;
const POLL_INTERVAL_MS = 3000;

const HeaderRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px 24px 0;
  gap: 16px;
`;

const DebugControl = styled.label`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
  color: #595959;
`;

const UsernameDebugInput = styled.input`
  padding: 6px 8px;
  border: 1px dashed #999;
  border-radius: 4px;
`;

function App() {
  const [username, setUsername] = useState("Maddie");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const latestTimestampRef = useRef<string | null>(null);
  const messageListRef = useRef<HTMLDivElement>(null);
  const hasScrolledToLatestRef = useRef(false);
  const messagesRef = useRef<ChatMessage[]>([]);
  const isFetchingOlderRef = useRef(false);
  const hasMoreOlderMessagesRef = useRef(true);

  const handleSendMessage = (event: FormEvent) => {
    event.preventDefault();
    if (newMessage.trim() === "") return;

    const tempId = `temp-${Date.now()}`;
    const messageText = newMessage;

    setMessages((prevMessages) => [
      ...prevMessages,
      {
        _id: tempId,
        author: username,
        message: messageText,
        createdAt: new Date().toISOString(),
      },
    ]);
    setNewMessage("");

    requestAnimationFrame(() => {
      const container = messageListRef.current;
      if (!container) return;
      container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
    });

    createMessage({ author: username, message: messageText })
      .then((createdMessage) => {
        setMessages((prevMessages) => {
          // A poll tick can beat this response and already have inserted the
          // same message under its real _id. If we only swapped tempId for
          // createdMessage here, that poll-inserted copy would be left behind
          // and the message would render twice. So we drop both the temp
          // placeholder and any pre-existing copy with the real _id, then add
          // createdMessage back exactly once.
          const messagesWithoutTempOrDuplicate: ChatMessage[] = [];

          for (const message of prevMessages) {
            const isTempPlaceholder = message._id === tempId;
            const isDuplicateOfConfirmedMessage =
              message._id === createdMessage._id;

            if (isTempPlaceholder || isDuplicateOfConfirmedMessage) {
              continue;
            }

            messagesWithoutTempOrDuplicate.push(message);
          }

          return [...messagesWithoutTempOrDuplicate, createdMessage];
        });
        if (
          !latestTimestampRef.current ||
          createdMessage.createdAt > latestTimestampRef.current
        ) {
          latestTimestampRef.current = createdMessage.createdAt;
        }
      })
      .catch((error) => {
        console.error("Error sending message:", error);
        setMessages((prevMessages) =>
          prevMessages.filter((message) => message._id !== tempId),
        );
        setSendError("Failed to send message. Please try again.");
        setTimeout(() => setSendError(null), 4000);
      });
  };

  useEffect(() => {
    handleFetchMessages();
  }, []);

  useEffect(() => {
    if (hasScrolledToLatestRef.current) return;
    if (messages.length === 0) return;
    if (!messageListRef.current) return;

    messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
    hasScrolledToLatestRef.current = true;
  }, [messages]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    const container = messageListRef.current;
    if (!container) return;

    const handleScroll = () => {
      const isScrolledToTop = container.scrollTop <= 0;
      if (!isScrolledToTop) return;
      if (isFetchingOlderRef.current) return;
      if (!hasMoreOlderMessagesRef.current) return;

      const oldestLoadedMessage = messagesRef.current[0];
      if (!oldestLoadedMessage) return;

      isFetchingOlderRef.current = true;
      setLoadingMessages(true);
      const scrollHeightBeforeFetch = container.scrollHeight;

      getMessages({ limit: 10, before: oldestLoadedMessage.createdAt })
        .then((olderMessages) => {
          if (olderMessages.length === 0) {
            hasMoreOlderMessagesRef.current = false;
            return;
          }

          setMessages((prevMessages) => [...olderMessages, ...prevMessages]);

          // Prepending messages pushes the existing content down, but the
          // browser keeps scrollTop unchanged, which visually jumps the view.
          // Once the new messages are painted, add back the height we just
          // inserted so the user stays on the message they were looking at.
          requestAnimationFrame(() => {
            const scrollHeightAfterFetch = container.scrollHeight;
            container.scrollTop +=
              scrollHeightAfterFetch - scrollHeightBeforeFetch;
          });
        })
        .catch((error) => {
          console.error("Error fetching older messages:", error);
        })
        .finally(() => {
          isFetchingOlderRef.current = false;
          setLoadingMessages(false);
        });
    };

    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const intervalId = setInterval(() => {
      if (!latestTimestampRef.current) return;

      getMessages({ after: latestTimestampRef.current })
        .then((newMessages) => {
          if (newMessages.length === 0) return;

          setMessages((prevMessages) => {
            const existingIds = new Set(prevMessages.map((m) => m._id));
            const uniqueNewMessages = newMessages.filter(
              (m) => !existingIds.has(m._id),
            );
            return [...prevMessages, ...uniqueNewMessages];
          });

          latestTimestampRef.current =
            newMessages[newMessages.length - 1].createdAt;
        })
        .catch((error) => {
          console.error("Error polling messages:", error);
        });
    }, POLL_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, []);

  const handleFetchMessages = async () => {
    setLoadingMessages(true);
    getMessages({ limit: 10, before: new Date().toISOString() })
      .then((response) => {
        setMessages(response);
        if (response.length > 0) {
          latestTimestampRef.current = response[response.length - 1].createdAt;
        }
      })
      .catch((error) => {
        console.error("Error fetching messages:", error);
      })
      .finally(() => {
        setLoadingMessages(false);
      });
  };

  return (
    <AppContainer>
      <HeaderRow>
        <h1>Doodle Chat</h1>
        <DebugControl>
          Debug: username
          <UsernameDebugInput
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </DebugControl>
      </HeaderRow>
      {sendError && (
        <ErrorNotification role="alert">{sendError}</ErrorNotification>
      )}
      <MainSection
        ref={messageListRef}
        role="log"
        aria-live="polite"
        aria-label="Chat messages"
      >
        {loadingMessages && (
          <SpinnerContainer>
            <Spinner />
          </SpinnerContainer>
        )}
        {messages.map((message) => {
          return (
            <MessageBubble
              key={message._id}
              isOwnMessage={message.author === username}
            >
              {message.author !== username ? (
                <GrayText>{message.author}</GrayText>
              ) : (
                <VisuallyHidden>You</VisuallyHidden>
              )}
              <div>{decodeHtmlEntities(message.message)}</div>
              <GrayText align={message.author === username ? "right" : "left"}>
                {SHOW_RELATIVE_TIMESTAMPS
                  ? formatRelativeTime(message.createdAt)
                  : formatTimestamp(message.createdAt)}
              </GrayText>
            </MessageBubble>
          );
        })}
      </MainSection>
      <BottomSection>
        <InputSection onSubmit={handleSendMessage}>
          <Input
            type="text"
            placeholder="Message"
            aria-label="Type your message"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
          />
          <Button type="submit">Send</Button>
        </InputSection>
      </BottomSection>
    </AppContainer>
  );
}

export default App;
