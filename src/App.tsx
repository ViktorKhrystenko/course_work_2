import './App.css'
import Page from './core/Page'
import type {PageGeometry} from "./types/geometry.ts";

function App() {
  const geometry: PageGeometry = {
    trimWidth: 210,
    trimHeight: 297,

    bleed: 5,

    margins: {
      top: 0,
      bottom: 0,
      inner: 10,
      outer: 0,
    },

    isRightPage: false
  }

  return (<div>
    <Page
      geometry={geometry}
    />
  </div>);
}

export default App
