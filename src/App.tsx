import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import styled from "styled-components";
import type { ChatMessage } from "./api/types";
import { getMessages } from "./api/messages";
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
`;

const MainSection = styled.div`
  flex-grow: 1;
  align-self: center;
  display: flex;
  flex-direction: column;
  max-width: 640px;
  padding: 24px;
  box-sizing: content-box;
  gap: 16px;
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

const SHOW_RELATIVE_TIMESTAMPS = false;

function App() {
  const username = "Maddie";
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");

  const handleSendMessage = (event: FormEvent) => {
    event.preventDefault();
    if (newMessage.trim() === "") return;
    // TODO: Implement sending message to the server
  };

  useEffect(() => {
    handleFetchMessages();
  }, []);

  const handleFetchMessages = async () => {
    getMessages({ limit: 10 })
      .then((response) => {
        setMessages(response);
      })
      .catch((error) => {
        console.error("Error fetching messages:", error);
      });
  };

  return (
    <AppContainer>
      <h1 style={{ textAlign: "center" }}>Doodle Chat</h1>
      <MainSection role="log" aria-live="polite" aria-label="Chat messages">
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
