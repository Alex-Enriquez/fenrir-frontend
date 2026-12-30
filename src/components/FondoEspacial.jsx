// Fondo ambiental "Deep Space": capa fija y decorativa (no recibe clics ni la leen los lectores de pantalla).
// Las nebulosas y las estrellas son CSS (ver styles/deep-space.css); aquí solo se dibuja la constelación del lobo:
// una figura original, una cabeza de lobo de perfil formada por estrellas unidas con líneas finas.
const PUNTOS = [
  [96, 150], [140, 128], [178, 100], [196, 52], [226, 92], [262, 40],
  [276, 104], [300, 150], [276, 200], [226, 196], [170, 176], [126, 170],
]
const LINEAS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 0],
  [2, 4], [4, 9], [1, 11],
]
const OJO = [168, 130]
const LEJANAS = [[320, 62, 1.6], [42, 72, 1.3], [58, 224, 1.5], [336, 232, 1.4], [214, 252, 1.2], [20, 150, 1.1]]

function FondoEspacial() {
  return (
    <div className="fx-espacio" aria-hidden="true">
      <svg className="fx-espacio-lobo" viewBox="10 20 320 235" focusable="false">
        {LINEAS.map(([a, b]) => (
          <line key={`${a}-${b}`} className="l" x1={PUNTOS[a][0]} y1={PUNTOS[a][1]} x2={PUNTOS[b][0]} y2={PUNTOS[b][1]} />
        ))}
        <line className="l" x1={OJO[0]} y1={OJO[1]} x2={PUNTOS[2][0]} y2={PUNTOS[2][1]} />
        {PUNTOS.map(([x, y], i) => (
          <circle key={i} className="e" cx={x} cy={y} r={i === 0 || i === 3 || i === 5 ? 3 : 2.2} />
        ))}
        {LEJANAS.map(([x, y, r]) => <circle key={`${x}-${y}`} className="e" cx={x} cy={y} r={r} opacity="0.6" />)}
        <circle className="g" cx={OJO[0]} cy={OJO[1]} r="3.2" />
      </svg>
    </div>
  )
}

export default FondoEspacial
