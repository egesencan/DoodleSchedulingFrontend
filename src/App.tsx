import styled from 'styled-components'

const AppContainer = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
`

function App() {
  return (
    <AppContainer>
      <h1>Doodle Chat</h1>
    </AppContainer>
  )
}

export default App
