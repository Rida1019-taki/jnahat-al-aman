import { useEffect, useState } from 'react'
import Kintsugi from './Kintsugi.jsx'
import { Fountain, RiadArch, Zellige } from './Riad.jsx'
import Sky from './Sky.jsx'
import Wings from './Wings.jsx'
import { sceneFor } from './scenes.js'
import './scene.css'

// After this, the scene stands still: a calm picture, and no battery spent on drawing.
const REST_AFTER_MS = 40000

/** Decorative background of simple mode. The scene is chosen by name (see scenes.js). */
export default function Scene({ name }) {
  const scene = sceneFor(name)
  const [rest, setRest] = useState({ name, on: false })
  const resting = rest.name === name && rest.on

  useEffect(() => {
    const id = setTimeout(() => setRest({ name, on: true }), REST_AFTER_MS)
    return () => clearTimeout(id)
  }, [name])

  return (
    <div className="s-scene" data-time={scene.time} data-rest={resting ? 'true' : undefined} aria-hidden="true">
      <Sky time={scene.time} />
      {scene.arch && <RiadArch />}
      {scene.kintsugi && <Kintsugi key={name} variant={scene.kintsugi} draw />}
      <Wings {...scene.wings} />
      {scene.zellige && <Zellige corner="bottom" />}
      {scene.fountain && <Fountain />}
    </div>
  )
}
