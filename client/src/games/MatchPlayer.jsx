export function MatchPlayer({ name, mark, active, gameType }) {
  const four = gameType === 'connect-four'
  const label = four ? (mark === 'X' ? 'Лаймова фішка' : 'Фіолетова фішка') : mark

  return (
    <div className="tac-player" data-active={active || undefined}>
      {mark && (
        <span
          className={four ? `four-disc four-disc--${mark.toLowerCase()}` : `tac-mark tac-mark--${mark.toLowerCase()}`}
          aria-label={label}
          role="img"
        />
      )}
      <strong>{name}</strong>
    </div>
  )
}
